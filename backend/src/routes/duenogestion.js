import { Router } from 'express'
import { verificarDueno } from '../middleware/auth.js'
import { prisma } from '../lib/prisma.js'

const router = Router()

const suma = (l) => l.reduce((s, x) => s + x.cantidad * x.precioUnitario, 0)
const ACTIVOS = ['RECEPCIONADO', 'EN_PROCESO', 'TERMINADO']

function filtroFecha(q) {
  const f = {}
  if (q.desde) {
    const d = new Date(`${q.desde}T00:00:00`)
    if (isNaN(d)) return null
    f.gte = d
  }
  if (q.hasta) {
    const h = new Date(`${q.hasta}T23:59:59.999`)
    if (isNaN(h)) return null
    f.lte = h
  }
  return f
}

const incluirOrden = {
  vehiculo: {
    select: {
      id: true,
      patente: true,
      marca: true,
      modelo: true,
      anio: true,
      cliente: { select: { id: true, nombre: true, rut: true, telefono: true, correo: true } }
    }
  },
  usuario: { select: { id: true, nombre: true, email: true, rol: true } },
  ordenServicios: { include: { servicio: { select: { nombre: true } } } },
  ordenProductos: { include: { producto: { select: { nombre: true } } } },
  pagos: { select: { id: true, monto: true, metodo: true, fecha: true }, orderBy: { fecha: 'asc' } }
}

function armarOrden(o) {
  const total = suma(o.ordenServicios) + suma(o.ordenProductos)
  const pagado = o.pagos.reduce((s, p) => s + p.monto, 0)
  const cancelada = o.estado === 'CANCELADO'
  return {
    id: o.id,
    estado: o.estado,
    fechaIngreso: o.fechaIngreso,
    fechaEntrega: o.fechaEntrega,
    vehiculo: o.vehiculo ?? null,
    mecanico: o.usuario ?? null,
    servicios: o.ordenServicios.map((s) => ({
      nombre: s.servicio.nombre,
      cantidad: s.cantidad,
      precioUnitario: s.precioUnitario
    })),
    productos: o.ordenProductos.map((p) => ({
      nombre: p.producto.nombre,
      cantidad: p.cantidad,
      precioUnitario: p.precioUnitario
    })),
    total,
    pagado,
    saldo: cancelada ? 0 : Math.max(0, total - pagado),
    pagos: o.pagos
  }
}
// Clientes con información sensible y dinero asociado: ?q=
router.get('/clientes', verificarDueno, async (req, res) => {
  const q = String(req.query.q ?? '').trim() === 'undefined'
  ? ''
  : String(req.query.q ?? '').trim()
  try {
    const clientes = await prisma.cliente.findMany({
      select: {
        id: true,
        nombre: true,
        rut: true,
        telefono: true,
        correo: true,
        creadoEn: true,
        vehiculos: {
          select: {
            id: true,
            ordenesTrabajo: {
              select: {
                estado: true,
            ordenServicios: {
              select: {
                cantidad: true,
                precioUnitario: true
              }
            },
            ordenProductos: {
              select: {
                cantidad: true,
                precioUnitario: true
              }
            },
            pagos: {
              select: {
                monto: true
              }
            }
          }
        }
      }
    }
  },
  where: q
    ? {
        OR: [
          { nombre: { contains: q, mode: 'insensitive' } },
          { rut: { contains: q, mode: 'insensitive' } },
          { telefono: { contains: q } },
          { correo: { contains: q, mode: 'insensitive' } }
        ]
      }
    : undefined,
  orderBy: { nombre: 'asc' }
})

    res.json(
      clientes.map((c) => {
        let ordenes = 0
        let total = 0
        let pagado = 0
        let saldo = 0
        for (const v of c.vehiculos) {
          for (const o of v.ordenesTrabajo) {
            ordenes++
            const p = o.pagos.reduce((s, x) => s + x.monto, 0)
            pagado += p
            if (o.estado !== 'CANCELADO') {
              const t = suma(o.ordenServicios) + suma(o.ordenProductos)
              total += t
              saldo += Math.max(0, t - p)
            }
          }
        }
        return {
          id: c.id,
          nombre: c.nombre,
          rut: c.rut,
          telefono: c.telefono,
          correo: c.correo,
          cuentaPortal: c.perfil?.email ?? null,
          mecanico: c.registradoPor,
          creadoEn: c.creadoEn,
          vehiculos: c.vehiculos.length,
          ordenes,
          total,
          pagado,
          saldo
        }
      })
    )
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'No se pudieron obtener los clientes' })
  }
})

// Detalle de un cliente: datos, autos, órdenes con su trabajador, servicios y pagos
router.get('/clientes/:id', verificarDueno, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) return res.status(404).json({ error: 'Cliente no encontrado' })
  try {
    const cliente = await prisma.cliente.findUnique({
      where: { id },
      include: {
        perfil: { select: { email: true } },
        registradoPor: { select: { id: true, nombre: true, email: true, rol: true } },
        vehiculos: {
          orderBy: { creadoEn: 'desc' },
          include: { ordenesTrabajo: { orderBy: { fechaIngreso: 'desc' }, include: incluirOrden } }
        }
      }
    })
    if (!cliente) return res.status(404).json({ error: 'Cliente no encontrado' })

    const vehiculos = cliente.vehiculos.map((v) => ({
      id: v.id,
      patente: v.patente,
      marca: v.marca,
      modelo: v.modelo,
      anio: v.anio,
      kilometraje: v.kilometraje,
      ordenes: v.ordenesTrabajo.map(armarOrden)
    }))
    const todas = vehiculos.flatMap((v) => v.ordenes)
    const validas = todas.filter((o) => o.estado !== 'CANCELADO')

    res.json({
      id: cliente.id,
      nombre: cliente.nombre,
      rut: cliente.rut,
      telefono: cliente.telefono,
      correo: cliente.correo,
      cuentaPortal: cliente.perfil?.email ?? null,
      mecanico: cliente.registradoPor,
      creadoEn: cliente.creadoEn,
      resumen: {
        total: validas.reduce((s, o) => s + o.total, 0),
        pagado: todas.reduce((s, o) => s + o.pagado, 0),
        saldo: validas.reduce((s, o) => s + o.saldo, 0)
      },
      vehiculos
    })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'No se pudo obtener el cliente' })
  }
})

export default router
