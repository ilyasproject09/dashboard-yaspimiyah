import { supabase } from './supabase.js'
import { withLoading } from './loading.js'

const demoError = () => ({ message: 'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.' })

export async function fetchSettings(supabaseClient = supabase) {
  if (!supabaseClient) return null
  return withLoading('Memuat pengaturan...', async () => {
    const { data, error } = await supabaseClient.from('site_settings').select('*').eq('id', 1).single()
    if (error) throw error
    return data
  })
}

export async function updateSettings(patch) {
  if (!supabase) throw demoError()
  return withLoading('Menyimpan pengaturan...', async () => {
    const { data, error } = await supabase
      .from('site_settings')
      .update(patch)
      .eq('id', 1)
      .select()
      .single()
    if (error) throw error
    return data
  })
}

export async function insertRow(table, payload) {
  if (!supabase) {
    return { id: Date.now(), ...payload, created_at: new Date().toISOString() }
  }
  return withLoading('Menyimpan data...', async () => {
    const { data, error } = await supabase.from(table).insert(payload).select().single()
    if (error) throw error
    return data
  })
}

export async function updateRow(table, id, payload) {
  if (!supabase) return { id, ...payload }
  return withLoading('Menyimpan perubahan...', async () => {
    const { data, error } = await supabase.from(table).update(payload).eq('id', id).select().single()
    if (error) throw error
    return data
  })
}

export async function deleteRow(table, id) {
  if (!supabase) return true
  await withLoading('Menghapus data...', async () => {
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) throw error
  })
  return true
}

export function errorMessage(error) {
  if (!error) return ''
  return error.message || 'Terjadi kesalahan saat menghubungi database.'
}
