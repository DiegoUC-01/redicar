<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { entrar } from '@/services/auth'

const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const enviando = ref(false)

async function ingresar() {
  if (!email.value.trim() || !password.value) {
    error.value = 'Ingresa tu correo y contraseña'
    return
  }
  enviando.value = true
  error.value = ''
  const { error: e } = await entrar(email.value.trim(), password.value)
  enviando.value = false
  if (e) {
    error.value =
      e.status === 400
        ? 'Correo o contraseña incorrectos'
        : 'No se pudo conectar con el servidor. Revisa tu internet.'
    return
  }
  router.push({ name: 'home' })
}
</script>

<template>
  <div class="login-wrap">
    <form class="card login-card" novalidate @submit.prevent="ingresar">
      <h1>Serviteca</h1>
      <p class="subtitulo">Acceso del administrador</p>

      <div class="campo">
        <label for="email">Correo</label>
        <input id="email" v-model="email" type="email" autocomplete="username" />
      </div>

      <div class="campo" style="margin-top: 1rem">
        <label for="password">Contraseña</label>
        <input id="password" v-model="password" type="password" autocomplete="current-password" />
      </div>

      <p v-if="error" class="alerta alerta-error">{{ error }}</p>

      <div class="acciones">
        <button type="submit" class="btn btn-primario" :disabled="enviando">
          {{ enviando ? 'Ingresando...' : 'Ingresar' }}
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.login-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.login-card {
  width: 100%;
  max-width: 400px;
  margin-bottom: 0;
}
</style>