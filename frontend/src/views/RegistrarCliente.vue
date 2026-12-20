<script setup>
import { reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { clientesApi, mensajeError } from '@/services/api'
import { telefonoValido, correoValido } from '@/utils/validaciones'

const router = useRouter()
const form = reactive({ nombre: '', telefono: '', correo: '' })
const tocado = reactive({ telefono: false, correo: false })
const enviando = ref(false)
const error = ref('')

const errores = computed(() => ({
  telefono: !telefonoValido(form.telefono) ? 'Ingresa un teléfono válido' : '',
  correo: !correoValido(form.correo) ? 'Correo inválido' : ''
}))

const formValido = computed(
  () => form.nombre.trim() && !errores.value.telefono && !errores.value.correo
)

async function guardar() {
  Object.keys(tocado).forEach((k) => (tocado[k] = true))
  if (!formValido.value) return

  enviando.value = true
  error.value = ''
  try {
    const cliente = await clientesApi.crear({
      nombre: form.nombre.trim(),
      telefono: form.telefono.trim(),
      correo: form.correo.trim() || null
    })
    router.push(`/clientes/${cliente.id}`)
  } catch (e) {
    error.value = mensajeError(e, 'No se pudo registrar el cliente')
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <h1>Registrar cliente</h1>
  <p class="subtitulo">Después podrás asociarle uno o más vehículos</p>

  <form class="card" novalidate @submit.prevent="guardar">
    <div class="form-grid">
      <div class="campo">
        <label for="nombre">Nombre completo *</label>
        <input id="nombre" v-model="form.nombre" maxlength="120" required />
      </div>

      <div class="campo">
        <label for="telefono">Teléfono *</label>
        <input
          id="telefono"
          v-model="form.telefono"
          type="tel"
          placeholder="+56 9 1234 5678"
          maxlength="20"
          :class="{ invalido: tocado.telefono && errores.telefono }"
          @blur="tocado.telefono = true"
        />
        <small v-if="tocado.telefono && errores.telefono" class="error">
          {{ errores.telefono }}
        </small>
      </div>

      <div class="campo">
        <label for="correo">Correo</label>
        <input
          id="correo"
          v-model="form.correo"
          type="email"
          maxlength="120"
          :class="{ invalido: tocado.correo && errores.correo }"
          @blur="tocado.correo = true"
        />
        <small v-if="tocado.correo && errores.correo" class="error">{{ errores.correo }}</small>
      </div>
    </div>

    <p v-if="error" class="alerta alerta-error">{{ error }}</p>

    <div class="acciones">
      <button type="submit" class="btn btn-primario" :disabled="enviando">
        {{ enviando ? 'Guardando...' : 'Guardar cliente' }}
      </button>
      <button type="button" class="btn btn-secundario" @click="router.back()">Cancelar</button>
    </div>
  </form>
</template>
