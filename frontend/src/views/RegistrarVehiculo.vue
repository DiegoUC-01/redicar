<script setup>
import { reactive, ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { clientesApi, vehiculosApi, mensajeError } from '@/services/api'
import { limpiarPatente, patenteValida } from '@/utils/validaciones'

const route = useRoute()
const router = useRouter()
const clientes = ref([])
const modoCliente = ref('existente')
const form = reactive({ clienteId: '', nombreCliente: '', telefonoCliente: '', correoCliente: '', patente: '', marca: '', modelo: '', anio: '', kilometraje: '' })
const tocado = reactive({ patente: false, anio: false })
const enviando = ref(false)
const cargando = ref(true)
const error = ref('')
const anioActual = new Date().getFullYear()
const errores = computed(() => ({
  patente: !patenteValida(form.patente) ? 'Patente inválida (ej: BBCL23 o AB1234)' : '',
  anio: !Number.isInteger(Number(form.anio)) || form.anio < 1950 || form.anio > anioActual + 1 ? 'Año inválido' : '',
  cliente: modoCliente.value === 'nuevo' && !form.nombreCliente.trim() ? 'Ingresa el nombre del cliente' : '',
  telefono: modoCliente.value === 'nuevo' && !form.telefonoCliente.trim() ? 'Ingresa el teléfono del cliente' : ''
}))
const formValido = computed(() => form.marca.trim() && form.modelo.trim() && !errores.value.patente && !errores.value.anio && !errores.value.cliente && !errores.value.telefono && (modoCliente.value !== 'existente' || !!form.clienteId))
function alSalirPatente() { tocado.patente = true; form.patente = limpiarPatente(form.patente) }
async function guardar() {
  Object.keys(tocado).forEach(k => tocado[k] = true)
  if (!formValido.value) return
  enviando.value = true; error.value = ''
  try {
    let clienteId = null
    if (modoCliente.value === 'existente') clienteId = Number(form.clienteId)
    if (modoCliente.value === 'nuevo') {
      const c = await clientesApi.crear({ nombre: form.nombreCliente.trim(), telefono: form.telefonoCliente.trim(), correo: form.correoCliente.trim() || null })
      clienteId = c.id
    }
    const vehiculo = await vehiculosApi.crear({ clienteId, patente: limpiarPatente(form.patente), marca: form.marca.trim(), modelo: form.modelo.trim(), anio: Number(form.anio), kilometraje: form.kilometraje === '' ? null : Number(form.kilometraje) })
    if (clienteId) router.push(`/clientes/${clienteId}`)
    else router.push(`/vehiculos/${vehiculo.id}/historial`)
  } catch (e) { error.value = mensajeError(e, 'No se pudo registrar el vehículo') }
  finally { enviando.value = false }
}
onMounted(async () => {
  try {
    clientes.value = await clientesApi.listar()
    if (route.query.clienteId) { form.clienteId = String(route.query.clienteId); modoCliente.value = 'existente' }
  } catch (e) { error.value = mensajeError(e, 'No se pudieron cargar los clientes') }
  finally { cargando.value = false }
})
</script>

<template>
  <h1>Registrar vehículo</h1>
  <p class="subtitulo">Completa los datos del vehículo y elige si deseas asociarlo a un cliente.</p>
  <p v-if="cargando">Cargando...</p>
  <form v-else class="card" novalidate @submit.prevent="guardar">
    <h2>Registro de cliente</h2>
    <div class="opciones-cliente">
      <label><input v-model="modoCliente" type="radio" value="existente" /> Seleccionar cliente creado</label>
      <label><input v-model="modoCliente" type="radio" value="nuevo" /> Crear cliente</label>
      <label><input v-model="modoCliente" type="radio" value="sin-cliente" /> Sin registro de cliente</label>
    </div>
    <div v-if="modoCliente === 'existente'" class="campo">
      <label for="cliente">Cliente *</label>
      <select id="cliente" v-model="form.clienteId"><option value="">Selecciona un cliente</option><option v-for="c in clientes" :key="c.id" :value="c.id">{{ c.nombre }} · {{ c.telefono }}</option></select>
    </div>
    <div v-if="modoCliente === 'nuevo'" class="form-grid">
      <div class="campo"><label>Nombre completo *</label><input v-model="form.nombreCliente" maxlength="120" /></div>
      <div class="campo"><label>Teléfono *</label><input v-model="form.telefonoCliente" maxlength="20" /></div>
      <div class="campo"><label>Correo</label><input v-model="form.correoCliente" type="email" maxlength="120" /></div>
    </div>
    <hr />
    <h2>Datos del vehículo</h2>
    <div class="form-grid">
      <div class="campo"><label for="patente">Patente *</label><input id="patente" v-model="form.patente" maxlength="8" @blur="alSalirPatente" /><small v-if="tocado.patente && errores.patente" class="error">{{ errores.patente }}</small></div>
      <div class="campo"><label for="marca">Marca *</label><input id="marca" v-model="form.marca" maxlength="50" /></div>
      <div class="campo"><label for="modelo">Modelo *</label><input id="modelo" v-model="form.modelo" maxlength="50" /></div>
      <div class="campo"><label for="anio">Año *</label><input id="anio" v-model="form.anio" type="number" @blur="tocado.anio = true" /><small v-if="tocado.anio && errores.anio" class="error">{{ errores.anio }}</small></div>
      <div class="campo"><label for="kilometraje">Kilometraje</label><input id="kilometraje" v-model="form.kilometraje" type="number" min="0" /></div>
    </div>
    <p v-if="error" class="alerta alerta-error">{{ error }}</p>
    <div class="acciones"><button type="submit" class="btn btn-primario" :disabled="enviando || !formValido">{{ enviando ? 'Guardando...' : 'Guardar vehículo' }}</button><button type="button" class="btn btn-secundario" @click="router.back()">Cancelar</button></div>
  </form>
</template>

<style scoped>
.opciones-cliente { display:flex; flex-wrap:wrap; gap:.8rem; margin: .8rem 0 1.2rem; }
.opciones-cliente label { display:flex; align-items:center; gap:.45rem; padding:.75rem 1rem; border:1px solid var(--border); border-radius:12px; cursor:pointer; background:#fff; }
.opciones-cliente label:has(input:checked) { border-color:var(--primary); background:var(--primary-soft); }
hr { border:0; border-top:1px solid var(--border); margin:1.5rem 0; }
</style>
