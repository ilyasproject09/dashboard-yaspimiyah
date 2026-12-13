import { supabase } from './supabase.js'

// Foto sekarang terpusat di Galeri: satu foto bisa dipakai banyak halaman
// (pengurus, berita, kegiatan, fasilitas, unit, profil, pengaturan, video).
// Karena itu, file di Storage TIDAK boleh dihapus hanya karena satu
// halaman menghapus foto itu. File hanya dihapus dari halaman Galeri Foto.
const fingerTables = [
  { table: 'people', column: 'photo' },
  { table: 'news', column: 'image' },
  { table: 'activities', column: 'image' },
  { table: 'facilities', column: 'image' },
  { table: 'videos', column: 'thumbnail' },
  { table: 'units', column: 'logo' },
  { table: 'units', column: 'hero_image' },
]

// Cek apakah URL foto masih dipakai di tabel mana pun.
export async function isPhotoInUse(url) {
  if (!supabase || !url) return false
  try {
    for (const { table, column } of fingerTables) {
      const { data } = await supabase.from(table).select('id').eq(column, url).limit(1)
      if (data && data.length > 0) return true
    }

    // Kolom JSON di units.data (leader.photo)
    const { data: units } = await supabase.from('units').select('data').limit(100)
    if (units) {
      for (const unit of units) {
        if (unit.data?.leader?.photo === url) return true
      }
    }

    // Kolom JSON di site_settings (logo, hero.image, profile.image)
    const { data: settingsRows } = await supabase
      .from('site_settings')
      .select('logo, hero, profile')
      .eq('id', 1)
    const settings = settingsRows?.[0]
    if (settings) {
      if (settings.logo === url) return true
      if (settings.hero?.image === url) return true
      if (settings.profile?.heroImage === url) return true
      if (settings.profile?.image === url) return true
    }
  } catch {
    // Bila cek gagal, anggap masih dipakai supaya file tidak terhapus.
    return true
  }
  return false
}
