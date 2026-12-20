import { supabase } from '@/services/supabase'
import { limpiarPatente } from '@/utils/validaciones'

// =====================================================================
// Utilidades
// =====================================================================

// Error con la misma forma que usaban las vistas (e.response.status / e.response.data)
export class ErrorApi extends Error {
  constructor(mensaje, status = 400, extra = {}) {
    super(mensaje)
    this.response = { status, data: { error: mensaje, ...extra } }
  }
}

export function mensajeError(e, porDefecto = 'Ocurrió un error') {
  if (e instanceof ErrorApi) return e.message
  return porDefecto
}

function traducir(error, msgs = {}) {
  const texto = error.message ?? ''
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(texto)) {
    return new ErrorApi('No se pudo conectar con el servidor. Revisa tu conexión a internet.', 0)
  }
  switch (error.code) {
    case '23505':
      return new ErrorApi(msgs.duplicado ?? 'Ya existe un registro con esos datos')
    case '23503':
      return new ErrorApi(msgs.referencia ?? 'No se puede completar: hay registros relacionados', 409)
    case '23514':
      return new ErrorApi(msgs.invalido ?? 'Valor no permitido')
    case '42501':
      return new ErrorApi('Sin permisos: inicia sesión con el correo del administrador', 403)
    case 'PGRST116':
      return new ErrorApi(msgs.noEncontrado ?? 'No encontrado', 404)
    case 'P0001': // raise exception de nuestras funciones SQL: ya viene en español
      return new ErrorApi(texto)
    default:
      console.error(error)
      return new ErrorApi(msgs.porDefecto ?? 'Ocurrió un error inesperado', 500)
  }
}

// Devuelve los datos o lanza un ErrorApi
function revisar({ data, error, status }, msgs = {}) {
  if (error) {
    if (status === 401 || error.code === 'PGRST301') {
      supabase.auth.signOut().finally(() => {
        window.location.href = '/login'
      })
    }
    throw traducir(error, msgs)
  }
  return data
}

// snake_case -> camelCase en todo el árbol (las vistas esperan camelCase)
const aCamel = (k) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
export function camelizar(v) {
  if (Array.isArray(v)) return v.map(camelizar)
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [aCamel(k), camelizar(x)]))
  }
  return v
}

const uno = (x) => (Array.isArray(x) ? (x[0] ?? null) : (x ?? null))

function ordenar(lista = [], campo, desc = false) {
  return [...lista].sort((a, b) => (a[campo] > b[campo] ? 1 : a[campo] < b[campo] ? -1 : 0) * (desc ? -1 : 1))
}

// Quita caracteres que rompen los filtros .or() de PostgREST
const buscar = (q) => String(q ?? '').replace(/[,()%*\\"]/g, ' ').trim()

const sumaLineas = (l = []) => l.reduce((s, x) => s + x.cantidad * x.precioUnitario, 0)
const totalDe = (o) => sumaLineas(o.ordenServicios) + sumaLineas(o.ordenProductos)

// IDs de vehículos que coinciden con un texto (patente, dueño, RUT y opcionalmente marca/modelo)
async function idsVehiculos(texto, conMarca = false) {
  const patente = limpiarPatente(texto) || texto
  const cond = [`patente.ilike.%${patente}%`]
  if (conMarca) cond.push(`marca.ilike.%${texto}%`, `modelo.ilike.%${texto}%`)

  const [porVehiculo, porCliente] = await Promise.all([
    supabase.from('vehiculos').select('id').or(cond.join(',')),
    supabase.from('clientes').select('id').or(`nombre.ilike.%${texto}%,rut.ilike.%${texto}%`)
  ])
  const ids = new Set(revisar(porVehiculo).map((v) => v.id))
  const clienteIds = revisar(porCliente).map((c) => c.id)
  if (clienteIds.length) {
    const r = revisar(await supabase.from('vehiculos').select('id').in('cliente_id', clienteIds))
    r.forEach((v) => ids.add(v.id))
  }
  return [...ids]
}

// =====================================================================
// Resumen (pantalla de inicio)
// =====================================================================
export const resumenApi = {
  async obtener() {
    const [c, v, o, p] = await Promise.all([
      supabase.from('clientes').select('id', { count: 'exact', head: true }),
      supabase.from('vehiculos').select('id', { count: 'exact', head: true }),
      supabase
        .from('ordenes_trabajo')
        .select('id', { count: 'exact', head: true })
        .in('estado', ['RECEPCIONADO', 'EN_PROCESO', 'TERMINADO']),
      supabase.from('productos').select('stock_actual, stock_minimo').eq('activo', true)
    ])
    ;[c, v, o, p].forEach((r) => r.error && revisar(r))
    return {
      clientes: c.count ?? 0,
      vehiculos: v.count ?? 0,
      ordenesActivas: o.count ?? 0,
      stockBajo: p.data.filter((x) => x.stock_actual <= x.stock_minimo).length
    }
  }
}

// =====================================================================
// Clientes
// =====================================================================
export const clientesApi = {
  async listar(q = '') {
    let query = supabase.from('clientes').select('*, vehiculos(id)').order('nombre')
    const texto = buscar(q)
    if (texto) {
      query = query.or(
        `nombre.ilike.%${texto}%,rut.ilike.%${texto}%,telefono.ilike.%${texto}%,correo.ilike.%${texto}%`
      )
    }
    return camelizar(revisar(await query))
  },

  async obtener(id) {
    const c = revisar(
      await supabase.from('clientes').select('*, vehiculos(*)').eq('id', id).maybeSingle()
    )
    if (!c) throw new ErrorApi('Cliente no encontrado', 404)
    const r = camelizar(c)
    r.vehiculos = ordenar(r.vehiculos, 'creadoEn', true)
    return r
  },

  async crear(d) {
    const c = revisar(
      await supabase
        .from('clientes')
        .insert({ nombre: d.nombre, rut: d.rut || null, telefono: d.telefono, correo: d.correo || null })
        .select()
        .single(),
      { duplicado: 'Ya existe un cliente con ese RUT' }
    )
    return camelizar(c)
  },

  // Si tiene historial y no se fuerza, lanza el mismo 409 que usaba la vista
  async eliminar(id, force = false) {
    const r = revisar(await supabase.rpc('eliminar_cliente', { p_id: id, p_forzar: force }))
    if (r?.requiere_confirmacion) {
      throw new ErrorApi('El cliente tiene historial asociado', 409, {
        codigo: 'CLIENTE_CON_HISTORIAL',
        ordenes: r.ordenes,
        presupuestos: r.presupuestos
      })
    }
    return { ok: true }
  }
}

// =====================================================================
// Vehículos
// =====================================================================
export const vehiculosApi = {
  async listar(q = '') {
    let query = supabase
      .from('vehiculos')
      .select('*, cliente:clientes(id, nombre, telefono, rut)')
      .order('creado_en', { ascending: false })
      .limit(500)
    const texto = buscar(q)
    if (texto) {
      const ids = await idsVehiculos(texto, true)
      if (!ids.length) return []
      query = query.in('id', ids)
    }
    return camelizar(revisar(await query))
  },

  async historial(id) {
    const v = revisar(
      await supabase
        .from('vehiculos')
        .select(
          `*, cliente:clientes(*),
           ordenes_trabajo(*, orden_servicios(*, servicio:servicios(*)), orden_productos(*, producto:productos(*)))`
        )
        .eq('id', id)
        .maybeSingle()
    )
    if (!v) throw new ErrorApi('Vehiculo no encontrado', 404)
    const r = camelizar(v)
    r.ordenesTrabajo = ordenar(r.ordenesTrabajo, 'fechaIngreso', true)
    return r
  },

  async crear(d) {
    const v = revisar(
      await supabase
        .from('vehiculos')
        .insert({
          cliente_id: d.clienteId || null,
          patente: limpiarPatente(d.patente),
          marca: d.marca,
          modelo: d.modelo,
          anio: d.anio,
          kilometraje: d.kilometraje ?? null
        })
        .select()
        .single(),
      { duplicado: 'Ya existe un vehiculo con esa patente', invalido: 'Patente o año inválido' }
    )
    return camelizar(v)
  },

  async actualizar(id, d) {
    const cambios = {}
    if (d.kilometraje !== undefined) cambios.kilometraje = d.kilometraje
    const v = revisar(await supabase.from('vehiculos').update(cambios).eq('id', id).select().single())
    return camelizar(v)
  },

  async eliminar(id) {
    revisar(await supabase.from('vehiculos').delete().eq('id', id), {
      referencia: 'No se puede eliminar el vehiculo porque tiene ordenes o presupuestos asociados'
    })
    return { ok: true }
  }
}

// =====================================================================
// Servicios (catálogo)
// =====================================================================
export const serviciosApi = {
  async listar(soloActivos = false) {
    let query = supabase.from('servicios').select('*').order('nombre')
    if (soloActivos) query = query.eq('activo', true)
    return camelizar(revisar(await query))
  },

  async crear(d) {
    const s = revisar(
      await supabase
        .from('servicios')
        .insert({ nombre: d.nombre, descripcion: d.descripcion || null, precio_base: d.precioBase })
        .select()
        .single(),
      { duplicado: 'Ya existe un servicio con ese nombre' }
    )
    return camelizar(s)
  },

  async actualizar(id, d) {
    const cambios = {}
    if (d.nombre !== undefined) cambios.nombre = d.nombre
    if (d.descripcion !== undefined) cambios.descripcion = d.descripcion || null
    if (d.precioBase !== undefined) cambios.precio_base = d.precioBase
    if (d.activo !== undefined) cambios.activo = d.activo
    const s = revisar(
      await supabase.from('servicios').update(cambios).eq('id', id).select().single(),
      { duplicado: 'Ya existe un servicio con ese nombre', noEncontrado: 'Servicio no encontrado' }
    )
    return camelizar(s)
  }
}

// =====================================================================
// Inventario
// =====================================================================
export const categoriasApi = {
  async listar() {
    return camelizar(revisar(await supabase.from('categorias_producto').select('*').order('nombre')))
  },
  async crear(nombre) {
    const c = revisar(
      await supabase.from('categorias_producto').insert({ nombre }).select().single(),
      { duplicado: 'Ya existe una categoría con ese nombre' }
    )
    return camelizar(c)
  }
}

export const productosApi = {
  async listar(params = {}) {
    let query = supabase.from('productos').select('*, categoria:categorias_producto(*)').order('nombre')
    const texto = buscar(params.q)
    if (texto) query = query.or(`nombre.ilike.%${texto}%,codigo.ilike.%${texto}%,marca.ilike.%${texto}%`)
    if (params.categoriaId) query = query.eq('categoria_id', params.categoriaId)
    if (params.activos) query = query.eq('activo', true)
    let lista = camelizar(revisar(await query))
    if (params.stockBajo) lista = lista.filter((p) => p.stockActual <= p.stockMinimo)
    return lista
  },

  async obtener(id) {
    const p = revisar(
      await supabase
        .from('productos')
        .select('*, categoria:categorias_producto(*), movimientos_inventario(*)')
        .eq('id', id)
        .maybeSingle()
    )
    if (!p) throw new ErrorApi('Producto no encontrado', 404)
    const r = camelizar(p)
    r.movimientosInventario = ordenar(r.movimientosInventario, 'fecha', true).slice(0, 50)
    return r
  },

  // Si trae stock inicial, se registra como ENTRADA
  async crear(d) {
    const p = revisar(
      await supabase
        .from('productos')
        .insert({
          nombre: d.nombre,
          marca: d.marca || null,
          codigo: d.codigo || null,
          categoria_id: d.categoriaId || null,
          costo: d.costo,
          precio_venta: d.precioVenta,
          stock_minimo: d.stockMinimo
        })
        .select('id')
        .single(),
      { duplicado: 'Ya existe un producto con ese código' }
    )
    if (d.stockActual > 0) {
      revisar(
        await supabase.rpc('registrar_movimiento', {
          p_producto_id: p.id,
          p_tipo: 'ENTRADA',
          p_cantidad: d.stockActual,
          p_motivo: 'Stock inicial'
        })
      )
    }
    return { id: p.id }
  },

  // El stock solo cambia con movimientos
  async actualizar(id, d) {
    const columnas = {
      nombre: 'nombre',
      marca: 'marca',
      codigo: 'codigo',
      categoriaId: 'categoria_id',
      costo: 'costo',
      precioVenta: 'precio_venta',
      stockMinimo: 'stock_minimo',
      activo: 'activo'
    }
    const cambios = {}
    for (const [campo, columna] of Object.entries(columnas)) {
      if (d[campo] !== undefined) cambios[columna] = d[campo]
    }
    if ('codigo' in cambios) cambios.codigo = cambios.codigo || null
    if ('categoria_id' in cambios) cambios.categoria_id = cambios.categoria_id || null
    const p = revisar(
      await supabase.from('productos').update(cambios).eq('id', id).select().single(),
      { duplicado: 'Ya existe un producto con ese código', noEncontrado: 'Producto no encontrado' }
    )
    return camelizar(p)
  },

  async movimiento(id, d) {
    revisar(
      await supabase.rpc('registrar_movimiento', {
        p_producto_id: id,
        p_tipo: d.tipo,
        p_cantidad: d.cantidad,
        p_motivo: d.motivo || null
      })
    )
    return { ok: true }
  }
}

// =====================================================================
// Órdenes de trabajo
// =====================================================================
const aItemsServicio = (l = []) =>
  l.map((x) => ({ servicio_id: x.servicioId, cantidad: x.cantidad, precio_unitario: x.precioUnitario }))
const aItemsProducto = (l = []) =>
  l.map((x) => ({ producto_id: x.productoId, cantidad: x.cantidad, precio_unitario: x.precioUnitario }))

export const ordenesApi = {
  async listar({ q = '', estado } = {}) {
    let query = supabase
      .from('ordenes_trabajo')
      .select(
        `*, vehiculo:vehiculos(id, patente, marca, modelo, cliente:clientes(id, nombre, rut)),
         orden_servicios(cantidad, precio_unitario), orden_productos(cantidad, precio_unitario)`
      )
      .order('fecha_ingreso', { ascending: false })
      .limit(200)
    if (estado) query = query.eq('estado', estado)

    const texto = buscar(q)
    if (texto) {
      const ids = await idsVehiculos(texto)
      const cond = []
      if (ids.length) cond.push(`vehiculo_id.in.(${ids.join(',')})`)
      if (/^\d{1,9}$/.test(texto)) cond.push(`id.eq.${texto}`)
      if (!cond.length) return []
      query = query.or(cond.join(','))
    }

    return camelizar(revisar(await query)).map(({ ordenServicios, ordenProductos, ...o }) => ({
      ...o,
      total: totalDe({ ordenServicios, ordenProductos })
    }))
  },

  async obtener(id) {
    const o = revisar(
      await supabase
        .from('ordenes_trabajo')
        .select(
          `*, vehiculo:vehiculos(*, cliente:clientes(*)),
           orden_servicios(*, servicio:servicios(id, nombre)),
           orden_productos(*, producto:productos(id, nombre, codigo)),
           estadosHistorial:orden_estados_historial(*)`
        )
        .eq('id', id)
        .maybeSingle()
    )
    if (!o) throw new ErrorApi('Orden no encontrada', 404)
    const r = camelizar(o)
    r.ordenServicios = ordenar(r.ordenServicios, 'id')
    r.ordenProductos = ordenar(r.ordenProductos, 'id')
    r.estadosHistorial = ordenar(r.estadosHistorial, 'fecha')
    r.total = totalDe(r)
    return r
  },

  async crear(d) {
    const id = revisar(
      await supabase.rpc('crear_orden', {
        p_vehiculo_id: d.vehiculoId,
        p_km_ingreso: d.kmIngreso ?? null,
        p_observaciones: d.observaciones || null,
        p_servicios: aItemsServicio(d.servicios),
        p_productos: aItemsProducto(d.productos)
      })
    )
    return { id }
  },

  async eliminar(id) {
    revisar(await supabase.rpc('eliminar_orden', { p_orden_id: id }))
    return { ok: true }
  },

  async cambiarEstado(id, estado) {
    revisar(await supabase.rpc('cambiar_estado_orden', { p_orden_id: Number(id), p_estado: estado }))
    return this.obtener(id)
  },

  async agregarServicio(id, d) {
    revisar(
      await supabase.rpc('agregar_items_orden', {
        p_orden_id: Number(id),
        p_servicios: aItemsServicio([d]),
        p_productos: []
      })
    )
    return this.obtener(id)
  },

  async agregarProducto(id, d) {
    revisar(
      await supabase.rpc('agregar_items_orden', {
        p_orden_id: Number(id),
        p_servicios: [],
        p_productos: aItemsProducto([d])
      })
    )
    return this.obtener(id)
  }
}

// =====================================================================
// Presupuestos
// =====================================================================
export const presupuestosApi = {
  async listar({ q = '', estado } = {}) {
    let query = supabase
      .from('presupuestos')
      .select('*, vehiculo:vehiculos(id, patente, marca, modelo, cliente:clientes(id, nombre, rut))')
      .order('id', { ascending: false })
      .limit(200)
    if (estado) query = query.eq('estado', estado)

    const texto = buscar(q)
    if (texto) {
      const ids = await idsVehiculos(texto)
      const cond = []
      if (ids.length) cond.push(`vehiculo_id.in.(${ids.join(',')})`)
      if (/^\d{1,9}$/.test(texto)) cond.push(`id.eq.${texto}`)
      if (!cond.length) return []
      query = query.or(cond.join(','))
    }
    return camelizar(revisar(await query))
  },

  async obtener(id) {
    const p = revisar(
      await supabase
        .from('presupuestos')
        .select('*, vehiculo:vehiculos(*, cliente:clientes(*)), detalle:presupuesto_detalle(*)')
        .eq('id', id)
        .maybeSingle()
    )
    if (!p) throw new ErrorApi('Presupuesto no encontrado', 404)
    const r = camelizar(p)
    r.detalle = ordenar(r.detalle, 'id')
    return r
  },

  async crear(d) {
    const id = revisar(
      await supabase.rpc('crear_presupuesto', {
        p_vehiculo_id: d.vehiculoId,
        p_validez_dias: d.validezDias,
        p_detalle: d.detalle.map((l) => ({
          servicio_id: l.servicioId,
          producto_id: l.productoId,
          cantidad: l.cantidad,
          precio_unitario: l.precioUnitario
        }))
      })
    )
    return { id }
  },

  async eliminar(id) {
    const borrados = revisar(
      await supabase.from('presupuestos').delete().eq('id', id).is('orden_id', null).select('id')
    )
    if (!borrados.length) {
      throw new ErrorApi('No se puede eliminar un presupuesto convertido en orden', 409)
    }
    return { ok: true }
  },

  async cambiarEstado(id, estado) {
    revisar(await supabase.rpc('cambiar_estado_presupuesto', { p_id: Number(id), p_estado: estado }))
    return { ok: true }
  },

  async convertirEnOrden(id) {
    const ordenId = revisar(await supabase.rpc('convertir_presupuesto_en_orden', { p_id: Number(id) }))
    return { ordenId }
  }
}

// =====================================================================
// Pagos y comprobantes
// =====================================================================
const conComprobante = (p) => ({ ...p, comprobante: uno(p.comprobante) })

export const pagosApi = {
  // desde / hasta: 'YYYY-MM-DD', ambos inclusive (hora local del dispositivo)
  async listar({ desde, hasta } = {}) {
    let query = supabase
      .from('pagos')
      .select(
        `*, comprobante:comprobantes(id, numero),
         orden:ordenes_trabajo(id, vehiculo:vehiculos(patente, cliente:clientes(nombre)))`
      )
      .order('fecha', { ascending: false })
      .limit(500)
    if (desde) query = query.gte('fecha', new Date(`${desde}T00:00:00`).toISOString())
    if (hasta) query = query.lte('fecha', new Date(`${hasta}T23:59:59.999`).toISOString())
    return camelizar(revisar(await query)).map(conComprobante)
  },

  async deOrden(ordenId) {
    const [pagosRes, resumenRes] = await Promise.all([
      supabase
        .from('pagos')
        .select('*, comprobante:comprobantes(id, numero)')
        .eq('orden_id', ordenId)
        .order('fecha'),
      supabase.from('ordenes_resumen').select('total, pagado, saldo').eq('id', ordenId).maybeSingle()
    ])
    const resumen = revisar(resumenRes)
    if (!resumen) throw new ErrorApi('Orden no encontrada', 404)
    return {
      ordenId,
      total: Number(resumen.total),
      pagado: Number(resumen.pagado),
      saldo: Number(resumen.saldo),
      pagos: camelizar(revisar(pagosRes)).map(conComprobante)
    }
  },

  async registrar(ordenId, d) {
    const pagoId = revisar(
      await supabase.rpc('registrar_pago', {
        p_orden_id: Number(ordenId),
        p_monto: d.monto,
        p_metodo: d.metodo
      })
    )
    const pago = revisar(
      await supabase
        .from('pagos')
        .select('*, comprobante:comprobantes(id, numero)')
        .eq('id', pagoId)
        .single()
    )
    return conComprobante(camelizar(pago))
  }
}

export const comprobantesApi = {
  async obtener(id) {
    const c = revisar(
      await supabase.from('comprobantes').select('*, pago:pagos(*)').eq('id', id).maybeSingle()
    )
    if (!c) throw new ErrorApi('Comprobante no encontrado', 404)

    const [ordenRes, resumenRes] = await Promise.all([
      supabase
        .from('ordenes_trabajo')
        .select(
          `*, vehiculo:vehiculos(patente, marca, modelo, cliente:clientes(nombre, rut)),
           orden_servicios(*, servicio:servicios(nombre)),
           orden_productos(*, producto:productos(nombre))`
        )
        .eq('id', c.pago.orden_id)
        .single(),
      supabase.from('ordenes_resumen').select('total, pagado, saldo').eq('id', c.pago.orden_id).single()
    ])
    const resumen = revisar(resumenRes)
    return camelizar({
      ...c,
      orden: {
        ...revisar(ordenRes),
        total: Number(resumen.total),
        pagado: Number(resumen.pagado),
        saldo: Number(resumen.saldo)
      }
    })
  }
}
// Cliente HTTP para comunicarse con el backend Express
export const api = {
  async get(ruta, config = {}) {
    const { data: { session } } = await supabase.auth.getSession()

    const baseURL = import.meta.env.VITE_API_URL.replace(/\/$/, '')
    const url = new URL(`${baseURL}${ruta}`)

    // Agregar parámetros de consulta
Object.entries(config.params || {}).forEach(([clave, valor]) => {
  if (
    valor !== undefined &&
    valor !== null &&
    String(valor).toLowerCase() !== 'undefined'
  ) {
    url.searchParams.append(clave, valor)
  }
})

    const respuesta = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {})
      }
    })

    const data = await respuesta.json().catch(() => ({}))

    if (!respuesta.ok) {
      const error = new Error(data.error || 'Error en la solicitud')
      error.response = {
        status: respuesta.status,
        data
      }
      throw error
    }

    return { data }
  }
}

// ==========================================
// REPORTES DEL DUEÑO
// ==========================================

const consultarReporte = async (reporte, filtros) => {
  const respuesta = await api.get(`/reportes/${reporte}`, {
    params: filtros
  })

  return respuesta.data
}

export const reportesApi = {
  resumen: (filtros) => consultarReporte('resumen', filtros),
  ganancias: (filtros) => consultarReporte('ganancias', filtros),
  servicios: (filtros) => consultarReporte('servicios', filtros),
  productos: (filtros) => consultarReporte('productos', filtros),
  rotacion: (filtros) => consultarReporte('rotacion', filtros),
  clientes: (filtros) => consultarReporte('clientes', filtros),
  general: (filtros) => consultarReporte('general', filtros)
}
