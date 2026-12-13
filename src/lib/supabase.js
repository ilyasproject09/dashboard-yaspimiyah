import { createClient } from '@supabase/supabase-js'
import { withLoading } from './loading.js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Dashboard tetap bisa dibuka tanpa .env (mode data contoh),
// dan otomatis memakai Supabase saat dua variabel ini terisi.
export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null

export async function getSession() {
  if (!supabase) return null
  return withLoading('Memeriksa sesi login...', async () => {
    const { data } = await supabase.auth.getSession()
    return data.session
  })
}

export async function signIn(email, password) {
  if (!supabase) return { demo: true }
  return withLoading('Masuk ke dashboard...', async () => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  })
}

export async function signOut() {
  if (!supabase) return
  await withLoading('Keluar dari dashboard...', async () => {
    await supabase.auth.signOut()
  })
}
