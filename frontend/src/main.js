import './assets/main.css'
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { iniciarSesion } from './services/auth'

// Se lee la sesión guardada antes de montar, para que el router sepa si hay login
iniciarSesion().finally(() => {
  createApp(App).use(router).mount('#app')
})