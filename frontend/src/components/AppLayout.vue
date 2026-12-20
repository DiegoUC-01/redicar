<script setup>
import { ref, computed } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { sesion, salir as cerrarSesion } from '@/services/auth'
import LogoRedicar from '@/components/LogoRedicar.vue'

const router = useRouter()
const menuAbierto = ref(false)
const email = computed(() => sesion.value?.user?.email)

const enlaces = [
  { to: '/', texto: 'Inicio', icono: '⌂' },
  { to: '/ordenes', texto: 'Órdenes', icono: '▤' },
  { to: '/presupuestos', texto: 'Presupuestos', icono: '▧' },
  { to: '/pagos', texto: 'Pagos', icono: '$' },
  { to: '/clientes', texto: 'Clientes', icono: '♙' },
  { to: '/vehiculos', texto: 'Vehículos', icono: '▰' },
  { to: '/servicios', texto: 'Servicios', icono: '⚙' },
  { to: '/productos', texto: 'Inventario', icono: '▦' },
  { to: '/dueno', texto: 'Panel de Resumen', icono: '▤' }
]

async function salir() {
  await cerrarSesion()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="layout-redicar">
    <aside class="sidebar-redicar" :class="{ abierto: menuAbierto }">
      <div class="marca-redicar">
        <RouterLink to="/" class="marca-logo"><LogoRedicar :alto="64" /></RouterLink>
        <button class="menu-movil" @click="menuAbierto = !menuAbierto" aria-label="Abrir menú">☰</button>
      </div>

      <p class="menu-etiqueta">MENÚ PRINCIPAL</p>
      <nav class="nav-redicar" @click="menuAbierto = false">
        <RouterLink v-for="e in enlaces" :key="e.to" :to="e.to" class="enlace-redicar">
          <span class="nav-icono">{{ e.icono }}</span>
          <span>{{ e.texto }}</span>
        </RouterLink>
      </nav>

      <div class="usuario-redicar">
        <div class="avatar-redicar">{{ (email || 'R').charAt(0).toUpperCase() }}</div>
        <div class="usuario-datos"><strong>Administrador</strong><small>{{ email }}</small></div>
        <button class="salir-redicar" @click="salir" title="Cerrar sesión" aria-label="Cerrar sesión">↪</button>
      </div>
    </aside>

    <main class="contenido-redicar"><RouterView /></main>
  </div>
</template>

<style scoped>
.layout-redicar { min-height: 100vh; display: flex; background: var(--bg); }
.sidebar-redicar { width: 248px; flex: 0 0 248px; min-height: 100vh; height: 100vh; position: sticky; top: 0; display: flex; flex-direction: column; padding: 1.2rem 1rem 1rem; background: #151a17; color: #fff; }
.marca-redicar { display: flex; align-items: center; justify-content: center; min-height: 86px; margin-bottom: 1.8rem; }
.marca-logo { display: flex; justify-content: center; align-items: center; width: 100%; padding: .35rem .55rem; border-radius: 13px; background: #fff; }
.menu-etiqueta { margin: 0 .7rem .7rem; color: #91a095; font-size: .68rem; font-weight: 800; letter-spacing: .12em; }
.nav-redicar { display: flex; flex-direction: column; gap: .35rem; flex: 1; }
.enlace-redicar { display: flex; align-items: center; gap: .85rem; padding: .78rem .85rem; color: #d5ddd7; border-radius: 11px; font-size: .92rem; font-weight: 600; text-decoration: none; transition: background .18s ease, color .18s ease, transform .18s ease; }
.enlace-redicar:hover { background: rgba(255,255,255,.09); color: #fff; transform: translateX(2px); }
.enlace-redicar.router-link-exact-active, .enlace-redicar.router-link-active:not([href='/']) { background: #218b35; color: #fff; box-shadow: 0 5px 14px rgba(20,120,43,.22); }
.nav-icono { width: 25px; height: 25px; display: inline-grid; place-items: center; border-radius: 8px; background: rgba(255,255,255,.09); font-size: 1rem; }
.enlace-redicar.router-link-active .nav-icono { background: rgba(255,255,255,.18); }
.usuario-redicar { display: flex; align-items: center; gap: .65rem; padding: 1rem .25rem .15rem; border-top: 1px solid rgba(255,255,255,.14); }
.avatar-redicar { width: 36px; height: 36px; flex: 0 0 36px; display: grid; place-items: center; border-radius: 50%; background: #e6f5e8; color: #18752b; font-weight: 800; }
.usuario-datos { display: flex; flex-direction: column; min-width: 0; flex: 1; gap: .12rem; }
.usuario-datos strong { font-size: .78rem; }
.usuario-datos small { color: #aeb9b0; font-size: .68rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.salir-redicar { width: 34px; height: 34px; border: 0; border-radius: 9px; background: rgba(255,255,255,.08); color: white; cursor: pointer; font-size: 1.2rem; }
.salir-redicar:hover { background: #b52c2c; }
.contenido-redicar { flex: 1; min-width: 0; max-width: 1500px; margin: 0 auto; padding: 2rem clamp(1rem, 3vw, 2.6rem); }
.menu-movil { display: none; }
@media (max-width: 760px) {
  .layout-redicar { display: block; }
  .sidebar-redicar { width: 100%; min-height: 0; height: auto; position: relative; padding: .7rem 1rem; }
  .marca-redicar { min-height: 54px; justify-content: flex-start; margin: 0; }
  .marca-logo { width: 155px; padding: .15rem .35rem; }
  .menu-movil { display: block; margin-left: auto; border: 0; border-radius: 9px; padding: .45rem .7rem; background: rgba(255,255,255,.1); color: white; font-size: 1.2rem; }
  .menu-etiqueta, .nav-redicar, .usuario-redicar { display: none; }
  .sidebar-redicar.abierto .menu-etiqueta { display: block; margin-top: 1rem; }
  .sidebar-redicar.abierto .nav-redicar { display: flex; }
  .sidebar-redicar.abierto .usuario-redicar { display: flex; margin-top: 1rem; }
  .contenido-redicar { padding: 1.2rem 1rem; }
}
</style>
