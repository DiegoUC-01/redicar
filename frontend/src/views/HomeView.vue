<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { sesion } from '@/services/auth'
import { resumenApi, mensajeError } from '@/services/api'
import LogoRedicar from '@/components/LogoRedicar.vue'

const email = computed(() => sesion.value?.user?.email)
const resumen = ref({ ordenesActivas: '—', stockBajo: '—', clientes: '—', vehiculos: '—' })
const error = ref('')
const nombre = computed(() => (email.value || '').split('@')[0] || 'Administrador')

onMounted(async () => {
  try { resumen.value = await resumenApi.obtener() }
  catch (e) { error.value = mensajeError(e) }
})
</script>

<template>
  <section class="inicio-redicar">
    <header class="inicio-cabecera">
      <div><span class="saludo-mini">PANEL DE CONTROL</span><h1>¡Bienvenido!</h1><p class="subtitulo">Gestiona tu serviteca de forma simple y ordenada.</p></div>
      <span class="sesion-pill">● Sesión activa</span>
    </header>

    <section class="bienvenida-card">
      <div class="bienvenida-texto">
        <span class="bienvenida-tag">REDICAR SERVITECA</span>
        <h2>Todo tu taller,<br><em>en un solo lugar.</em></h2>
        <p>Hola, {{ nombre }}. ¿Qué necesitas hacer hoy?</p>
        <RouterLink to="/ordenes/nueva" class="btn-inicio btn-inicio-verde"><span>＋</span> Nueva orden de trabajo <span>→</span></RouterLink>
      </div>
      <div class="bienvenida-logo"><LogoRedicar :alto="112" /></div>
      <div class="linea-verde"></div>
    </section>

    <div v-if="error" class="alerta alerta-error">{{ error }}</div>

    <section class="seccion-resumen">
      <div class="seccion-titulo"><div><h2>Resumen del taller</h2><p>Estado actual de tu serviteca</p></div></div>
      <div class="resumen-redicar">
        <RouterLink to="/ordenes" class="dato-redicar"><span class="dato-icono verde">▤</span><span class="dato-label">Órdenes activas</span><strong>{{ resumen.ordenesActivas }}</strong><small>Ver órdenes <b>→</b></small></RouterLink>
        <RouterLink to="/productos?stockBajo=true" class="dato-redicar"><span class="dato-icono naranja">▦</span><span class="dato-label">Productos con stock bajo</span><strong>{{ resumen.stockBajo }}</strong><small>Revisar inventario <b>→</b></small></RouterLink>
        <RouterLink to="/clientes" class="dato-redicar"><span class="dato-icono azul">♙</span><span class="dato-label">Clientes registrados</span><strong>{{ resumen.clientes }}</strong><small>Ver clientes <b>→</b></small></RouterLink>
        <RouterLink to="/vehiculos" class="dato-redicar"><span class="dato-icono gris">▰</span><span class="dato-label">Vehículos registrados</span><strong>{{ resumen.vehiculos }}</strong><small>Ver vehículos <b>→</b></small></RouterLink>
      </div>
    </section>

    <section class="seccion-acciones">
      <div class="seccion-titulo"><div><h2>Accesos rápidos</h2><p>Las tareas más habituales</p></div></div>
      <div class="acciones-redicar">
        <RouterLink to="/ordenes/nueva" class="accion-redicar accion-principal"><span class="accion-icono">＋</span><span><strong>Nueva orden</strong><small>Registrar un trabajo</small></span><b>→</b></RouterLink>
        <RouterLink to="/clientes/nuevo" class="accion-redicar"><span class="accion-icono">♙</span><span><strong>Nuevo cliente</strong><small>Agregar cliente</small></span><b>→</b></RouterLink>
        <RouterLink to="/vehiculos/nuevo" class="accion-redicar"><span class="accion-icono">▰</span><span><strong>Nuevo vehículo</strong><small>Registrar vehículo</small></span><b>→</b></RouterLink>
        <RouterLink to="/productos/nuevo" class="accion-redicar"><span class="accion-icono">▦</span><span><strong>Nuevo producto</strong><small>Agregar al inventario</small></span><b>→</b></RouterLink>
      </div>
    </section>
  </section>
</template>

<style scoped>
.inicio-redicar { max-width: 1240px; margin: 0 auto; }
.inicio-cabecera { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; margin-bottom: 1.35rem; }
.saludo-mini { color: var(--primary); font-size: .7rem; font-weight: 800; letter-spacing: .13em; }
.inicio-cabecera h1 { margin: .25rem 0 .35rem; font-size: clamp(1.65rem, 3vw, 2rem); letter-spacing: -.04em; }
.inicio-cabecera .subtitulo { margin: 0; }
.sesion-pill { display: inline-flex; align-items: center; gap: .4rem; padding: .48rem .75rem; border: 1px solid #cde8d1; border-radius: 999px; background: #f0faf1; color: #237d35; font-size: .75rem; font-weight: 700; white-space: nowrap; }
.bienvenida-card { min-height: 230px; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: clamp(1.4rem, 4vw, 2.4rem); margin-bottom: 1.8rem; border-radius: 20px; background: linear-gradient(115deg, #151a17 0%, #202b22 68%, #263b29 100%); color: white; box-shadow: 0 12px 30px rgba(24,45,29,.12); }
.bienvenida-texto { position: relative; z-index: 1; }
.bienvenida-tag { display: inline-block; padding: .32rem .6rem; border: 1px solid rgba(116,224,132,.4); border-radius: 999px; color: #9ce6a6; font-size: .67rem; font-weight: 800; letter-spacing: .1em; }
.bienvenida-card h2 { margin: .8rem 0 .45rem; font-size: clamp(1.55rem, 3vw, 2.25rem); line-height: 1.08; letter-spacing: -.04em; }
.bienvenida-card h2 em { color: #71d47e; font-style: normal; }
.bienvenida-card p { margin: 0 0 1.15rem; color: #d2ded4; font-size: .9rem; }
.btn-inicio { display: inline-flex; align-items: center; gap: .65rem; padding: .78rem 1rem; border-radius: 11px; font-weight: 750; font-size: .85rem; text-decoration: none; transition: transform .18s ease, box-shadow .18s ease; }
.btn-inicio:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(0,0,0,.2); }
.btn-inicio-verde { background: #39a94c; color: white; }
.bienvenida-logo { width: min(34%, 250px); padding: .65rem; border-radius: 15px; background: white; opacity: .98; }
.linea-verde { position: absolute; right: -50px; bottom: -95px; width: 360px; height: 180px; border: 22px solid rgba(75,190,89,.16); border-radius: 50%; transform: rotate(-20deg); }
.seccion-resumen, .seccion-acciones { margin-bottom: 1.8rem; }
.seccion-titulo { display: flex; align-items: center; justify-content: space-between; margin-bottom: .85rem; }
.seccion-titulo h2 { margin: 0 0 .2rem; font-size: 1.12rem; }
.seccion-titulo p { margin: 0; color: var(--muted); font-size: .8rem; }
.resumen-redicar { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .9rem; }
.dato-redicar { min-width: 0; display: grid; grid-template-columns: 42px 1fr; align-items: center; column-gap: .75rem; padding: 1rem; border: 1px solid var(--border); border-radius: 15px; background: white; color: var(--text); text-decoration: none; box-shadow: 0 3px 12px rgba(20,35,24,.035); transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
.dato-redicar:hover, .accion-redicar:hover { transform: translateY(-3px); border-color: #a9d9b0; box-shadow: 0 10px 22px rgba(20,65,30,.08); }
.dato-icono { grid-row: span 2; width: 42px; height: 42px; display: grid; place-items: center; border-radius: 12px; font-size: 1.15rem; font-weight: 800; }
.dato-icono.verde { color: #21843a; background: #eaf7ec; } .dato-icono.naranja { color: #bd761d; background: #fff4e5; } .dato-icono.azul { color: #3975a8; background: #eaf3fb; } .dato-icono.gris { color: #58645b; background: #eef1ee; }
.dato-label { color: var(--muted); font-size: .75rem; line-height: 1.3; }
.dato-redicar strong { font-size: 1.65rem; line-height: 1.2; }
.dato-redicar small { grid-column: 2; color: var(--primary); font-size: .7rem; font-weight: 700; }
.acciones-redicar { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .9rem; }
.accion-redicar { min-width: 0; display: flex; align-items: center; gap: .75rem; padding: .95rem; border: 1px solid var(--border); border-radius: 14px; background: white; color: var(--text); text-decoration: none; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
.accion-icono { width: 38px; height: 38px; flex: 0 0 38px; display: grid; place-items: center; border-radius: 11px; background: #edf7ee; color: var(--primary); font-size: 1.2rem; font-weight: 800; }
.accion-redicar > span:nth-child(2) { display: flex; flex-direction: column; gap: .15rem; min-width: 0; }
.accion-redicar strong { font-size: .8rem; } .accion-redicar small { color: var(--muted); font-size: .69rem; }
.accion-redicar > b { margin-left: auto; color: #7a887c; }
.accion-principal { border-color: #c9e6ce; background: #f6fcf7; }
.accion-principal .accion-icono { background: #218b35; color: white; }
@media (max-width: 1050px) { .resumen-redicar, .acciones-redicar { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 560px) { .inicio-cabecera { align-items: flex-start; flex-direction: column; } .bienvenida-card { min-height: 0; } .bienvenida-logo { width: 112px; } .resumen-redicar, .acciones-redicar { grid-template-columns: 1fr; } .dato-redicar { padding: .85rem; } }
</style>
