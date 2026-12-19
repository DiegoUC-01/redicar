import { createRouter, createWebHistory } from 'vue-router'
import { sesion } from '@/services/auth'
import AppLayout from '@/components/AppLayout.vue'
import Login from '@/views/Login.vue'
import HomeView from '@/views/HomeView.vue'
import ClientesView from '@/views/ClientesView.vue'
import RegistrarCliente from '@/views/RegistrarCliente.vue'
import ClienteDetalle from '@/views/ClienteDetalle.vue'
import VehiculosView from '@/views/VehiculosView.vue'
import RegistrarVehiculo from '@/views/RegistrarVehiculo.vue'
import VehiculoHistorial from '@/views/VehiculoHistorial.vue'
import OrdenesView from '@/views/OrdenesView.vue'
import NuevaOrden from '@/views/NuevaOrden.vue'
import OrdenDetalle from '@/views/OrdenDetalle.vue'
import ServiciosView from '@/views/ServiciosView.vue'
import ProductosView from '@/views/ProductosView.vue'
import RegistrarProducto from '@/views/RegistrarProducto.vue'
import ProductoDetalle from '@/views/ProductoDetalle.vue'
import PresupuestosView from '@/views/PresupuestosView.vue'
import NuevoPresupuesto from '@/views/NuevoPresupuesto.vue'
import PresupuestoDetalle from '@/views/PresupuestoDetalle.vue'
import PagosView from '@/views/PagosView.vue'
import ComprobanteView from '@/views/ComprobanteView.vue'
import DuenoLayout from '@/components/DuenoLayout.vue'
import Dueno from '@/views/Dueno.vue'
import DuenoPagos from '@/views/DuenoPagos.vue'
import DuenoPersonal from '@/views/DuenoPersonal.vue'
import DuenoClientes from '@/views/DuenoClientes.vue'
import DuenoReportes from '@/views/DuenoReportes.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: Login },
    {
      path: '/',
      component: AppLayout,
      meta: { requiereAuth: true },
      children: [
        { path: '', name: 'home', component: HomeView },
        { path: 'clientes', name: 'clientes', component: ClientesView },
        { path: 'clientes/nuevo', name: 'cliente-nuevo', component: RegistrarCliente },
        { path: 'clientes/:id', name: 'cliente-detalle', component: ClienteDetalle, props: true },
        { path: 'vehiculos', name: 'vehiculos', component: VehiculosView },
        { path: 'vehiculos/nuevo', name: 'vehiculo-nuevo', component: RegistrarVehiculo },
        {
          path: 'vehiculos/:id/historial',
          name: 'vehiculo-historial',
          component: VehiculoHistorial,
          props: true
        },
        { path: 'ordenes', name: 'ordenes', component: OrdenesView },
        { path: 'ordenes/nueva', name: 'orden-nueva', component: NuevaOrden },
        { path: 'ordenes/:id', name: 'orden-detalle', component: OrdenDetalle, props: true },
        { path: 'servicios', name: 'servicios', component: ServiciosView },
        { path: 'productos', name: 'productos', component: ProductosView },
        { path: 'productos/nuevo', name: 'producto-nuevo', component: RegistrarProducto },
        { path: 'productos/:id', name: 'producto-detalle', component: ProductoDetalle, props: true },
        { path: 'presupuestos', name: 'presupuestos', component: PresupuestosView },
        { path: 'presupuestos/nuevo', name: 'presupuesto-nuevo', component: NuevoPresupuesto },
        {
          path: 'presupuestos/:id',
          name: 'presupuesto-detalle',
          component: PresupuestoDetalle,
          props: true
        },
        { path: 'pagos', name: 'pagos', component: PagosView },
        { path: 'comprobantes/:id', name: 'comprobante', component: ComprobanteView, props: true }
      ]
    },
    {
  path: '/dueno',
  component: DuenoLayout,
  meta: { requiereAuth: true },
  children: [
    {
      path: '',
      name: 'dueno',
      component: Dueno
    },
    {
      path: 'pagos',
      name: 'dueno-pagos',
      component: DuenoPagos
    },
    {
      path: 'personal',
      name: 'dueno-personal',
      component: DuenoPersonal
    },
    {
      path: 'clientes',
      name: 'dueno-clientes',
      component: DuenoClientes
    },
    {
      path: 'reportes',
      name: 'dueno-reportes',
      component: DuenoReportes
    }
  ]
},
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

router.beforeEach((to) => {
  const autenticado = !!sesion.value
  if (to.meta.requiereAuth && !autenticado) return { name: 'login' }
  if (to.name === 'login' && autenticado) return { name: 'home' }
})

export default router