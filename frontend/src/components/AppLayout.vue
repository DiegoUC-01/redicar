<script setup>
import { ref, computed } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { sesion, salir as cerrarSesion } from '@/services/auth'

const router = useRouter()
const menuAbierto = ref(false)
const email = computed(() => sesion.value?.user?.email)

const enlaces = [
  { to: '/', texto: 'Inicio' },
  { to: '/ordenes', texto: 'Órdenes' },
  { to: '/presupuestos', texto: 'Presupuestos' },
  { to: '/pagos', texto: 'Pagos' },
  { to: '/clientes', texto: 'Clientes' },
  { to: '/vehiculos', texto: 'Vehículos' },
  { to: '/servicios', texto: 'Servicios' },
  { to: '/productos', texto: 'Inventario' }
]

async function salir() {
  await cerrarSesion()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="layout">
    <aside class="sidebar" :class="{ abierto: menuAbierto }">
      <div class="marca">
          <RouterLink to="/" class="marca-logo"><LogoRedicar :alto="52" /></RouterLink>
          <button class="menu-movil" @click="menuAbierto = !menuAbierto" aria-label="Menú">☰</button>
      </div>
      <nav @click="menuAbierto = false">
        <RouterLink v-for="e in enlaces" :key="e.to" :to="e.to" class="enlace">
          {{ e.texto }}
        </RouterLink>
      </nav>
      <div class="usuario">
        <small>{{ email }}</small>
        <button class="salir" @click="salir">Cerrar sesión</button>
      </div>
    </aside>

    <main class="contenido">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 230px;
  background: var(--sidebar);
  color: #fff;
  display: flex;
  flex-direction: column;
  padding: 1.25rem 1rem;
  position: sticky;
  top: 0;
  height: 100vh;
}

.marca {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 2rem;
}
.marca-logo {
  background: #fff;
  border-radius: 8px;
  padding: 0.35rem 0.6rem;
  display: block;
}

.enlace.router-link-exact-active,
.enlace.router-link-active:not([href='/']) {
  background: rgba(46, 209, 24, 0.16);
  color: #fff;
  box-shadow: inset 3px 0 0 var(--accent);
}

.menu-movil {
  display: none;
  margin-left: auto;
  background: none;
  border: none;
  color: #fff;
  font-size: 1.3rem;
  cursor: pointer;
}

nav {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  flex: 1;
}

.enlace {
  color: #cbd2dc;
  padding: 0.6rem 0.75rem;
  border-radius: 6px;
}

.enlace:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
}

.enlace.router-link-exact-active,
.enlace.router-link-active:not([href='/']) {
  background: rgba(232, 89, 12, 0.18);
  color: #fff;
}

.usuario {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.usuario small {
  color: #9aa4b2;
  overflow: hidden;
  text-overflow: ellipsis;
}

.salir {
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #fff;
  padding: 0.5rem;
  border-radius: 6px;
  cursor: pointer;
  font: inherit;
}

.contenido {
  flex: 1;
  padding: 2rem;
  max-width: 1100px;
  min-width: 0;
}

@media (max-width: 768px) {
  .layout {
    flex-direction: column;
  }
  .sidebar {
    width: 100%;
    height: auto;
    position: static;
    padding: 1rem;
  }
  .marca {
    margin-bottom: 0;
  }
  .menu-movil {
    display: block;
  }
  .sidebar nav,
  .sidebar .usuario {
    display: none;
  }
  .sidebar.abierto nav,
  .sidebar.abierto .usuario {
    display: flex;
    margin-top: 1rem;
  }
  .contenido {
    padding: 1rem;
  }
}
</style>