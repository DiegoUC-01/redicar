import { ref } from 'vue'
import { supabase } from '@/services/supabase'

// Sesión actual (null = sin iniciar sesión)
export const sesion = ref(null)

// Se llama una vez al arrancar la app, antes de montarla
export async function iniciarSesion() {
  const { data } = await supabase.auth.getSession()
  sesion.value = data.session
  supabase.auth.onAuthStateChange((_evento, nueva) => {
    sesion.value = nueva
  })
}

export const entrar = (email, password) => supabase.auth.signInWithPassword({ email, password })

export const salir = () => supabase.auth.signOut()