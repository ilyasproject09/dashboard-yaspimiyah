// Unggah file foto/video dari perangkat ke Supabase Storage (bucket "media").
// File disimpan di folder sesuai jenisnya: gallery/ untuk foto, videos/ untuk video.
// Yang disimpan ke database adalah URL publiknya.
import { supabase } from './supabase.js'
import { withLoading } from './loading.js'

export const FOLDER_PHOTO = 'gallery'
export const FOLDER_VIDEO = 'videos'

const sanitize = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

export function mediaStoragePath(folder, file) {
  const stamp = Date.now()
  const random = Math.random().toString(36).slice(2, 8)
  return `${folder}/${stamp}-${random}-${sanitize(file.name || 'file')}`
}

export async function uploadMedia(folder, file) {
  if (!supabase) {
    throw { message: 'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.' }
  }
  return withLoading('Mengunggah file...', async () => {
    const path = mediaStoragePath(folder, file)
    const { error } = await supabase.storage
      .from('media')
      .upload(path, file, {
        contentType: file.type || 'application/octet-stream',
        cacheControl: '3600',
        upsert: false,
      })
    if (error) throw error
    const { data } = supabase.storage.from('media').getPublicUrl(path)
    return { path, url: data.publicUrl }
  })
}

// Hapus file dari Storage bila URL-nya berasal dari bucket "media".
// URL path lama (/Assets/...) tidak disentuh.
export async function removeMediaByUrl(url) {
  if (!supabase || !url) return
  const path = storagePathFromUrl(url)
  if (!path) return
  await withLoading('Menghapus file...', async () => {
    const { error } = await supabase.storage.from('media').remove([path])
    if (error) throw error
  })
}

export function storagePathFromUrl(url) {
  if (!url || typeof url !== 'string') return null
  const marker = '/storage/v1/object/public/media/'
  const index = url.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(url.slice(index + marker.length).split(/[?#]/)[0])
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const step = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** step
  return `${value >= 10 ? value.toFixed(0) : value.toFixed(1)} ${units[step]}`
}
