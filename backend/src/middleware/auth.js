
import { prisma } from '../lib/prisma.js'

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY

const TTL_MS = 5 * 60 * 1000
const cachePerfiles = new Map()

export function invalidarPerfil(id) {
  cachePerfiles.delete(id)
}

async function obtenerPerfil(id, email, emailVerificado) {
  const enCache = cachePerfiles.get(id)

  if (enCache && enCache.expira > Date.now()) {
    return enCache.perfil
  }

  let perfil = await prisma.perfil.findUnique({
    where: { id }
  })

  // Vincular perfiles anteriores por correo verificado.
  // Esto permite migrar los IDs antiguos de Auth0 a Supabase.
  if (!perfil && email && emailVerificado) {
    const existentes = await prisma.perfil.findMany({
      where: {
        email: {
          equals: email,
          mode: 'insensitive'
        },
        rol: { not: 'cliente' }
      }
    })

    if (existentes.length === 1) {
      perfil = await prisma.perfil.update({
        where: { id: existentes[0].id },
        data: { id }
      })
    } else if (existentes.length > 1) {
      console.warn(
        `Perfil ambiguo para ${email}: hay varios perfiles con el mismo correo`
      )
    }
  }

  if (perfil) {
    cachePerfiles.set(id, {
      perfil,
      expira: Date.now() + TTL_MS
    })
  }

  return perfil
}

// Validar el token directamente con Supabase Auth.
export async function identificar(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')

  if (!token) {
    return res.status(401).json({ error: 'No autorizado' })
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.error('Faltan SUPABASE_URL o SUPABASE_ANON_KEY en el backend')
    return res.status(500).json({
      error: 'La autenticación del servidor no está configurada'
    })
  }

  try {
    const respuesta = await fetch(
      `${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    )

    if (!respuesta.ok) {
      return res.status(401).json({ error: 'Token inválido o sesión vencida' })
    }

    const usuario = await respuesta.json()

    if (!usuario.id) {
      return res.status(401).json({ error: 'Usuario no válido' })
    }

    const id = usuario.id
    const email = usuario.email?.toLowerCase() ?? null
    const emailVerificado = Boolean(usuario.email_confirmed_at)

    req.auth = { id, email }

    req.perfil = await obtenerPerfil(
      id,
      email,
      emailVerificado
    )

    next()
  } catch (e) {
    console.error('Error al verificar usuario Supabase:', e)

    return res.status(500).json({
      error: 'Error al verificar el usuario'
    })
  }
}

// Solo administradores / trabajadores.
export function soloPersonal(req, res, next) {
  if (!req.perfil || req.perfil.rol === 'cliente') {
    return res.status(403).json({
      error: 'Tu cuenta no está autorizada para usar el sistema',
      codigo: 'NO_AUTORIZADO'
    })
  }

  req.usuario = {
    id: req.perfil.id,
    email: req.perfil.email,
    rol: req.perfil.rol
  }

  next()
}

// Solo clientes con cuenta vinculada a un RUT.
export function soloCliente(req, res, next) {
  if (
    !req.perfil ||
    req.perfil.rol !== 'cliente' ||
    !req.perfil.clienteRut
  ) {
    return res.status(403).json({
      error: 'Debes vincular tu cuenta con tu RUT',
      codigo: 'SIN_VINCULAR'
    })
  }

  req.cliente = { rut: req.perfil.clienteRut }

  next()
}

// Solo el dueño.
export function soloDueno(req, res, next) {
  if (!req.perfil || req.perfil.rol !== 'dueno') {
    return res.status(403).json({
      error: 'Solo el dueño puede acceder a esta sección',
      codigo: 'SOLO_DUENO'
    })
  }

  next()
}

export const verificarToken = [identificar, soloPersonal]
export const verificarDueno = [identificar, soloPersonal, soloDueno]
