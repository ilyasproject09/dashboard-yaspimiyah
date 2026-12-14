// UI saja: data donasi disimpan di browser (localStorage), belum ke database.
const STORAGE_KEY = 'yaspimiyah-donations-ui-v2'

export const METHOD_OPTIONS = ['Bank', 'E-Wallet', 'Tunai']
export const STATUS_OPTIONS = ['Selesai', 'Pending', 'Gagal']
export const CATEGORIES = ['Umum', 'Pendidikan Santri', 'Pembangunan Masjid', 'Operasional Yayasan', 'Sosial & Kemanusiaan']

export function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return []
    const parsed = JSON.parse(saved)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveTransactions(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Penyimpanan browser tidak tersedia. UI tetap jalan, data hanya tampil selama halaman terbuka.
  }
}

// Saldo hanya menghitung transaksi berstatus Selesai.
export function donationSummary(items) {
  const done = items.filter((item) => item.status === 'Selesai')
  const masuk = done.filter((item) => item.type === 'masuk').reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const keluar = done.filter((item) => item.type === 'keluar').reduce((sum, item) => sum + Number(item.amount || 0), 0)
  return {
    balance: masuk - keluar,
    masuk,
    keluar,
    pending: items.filter((item) => item.status === 'Pending').length,
    doneCount: done.length,
    total: items.length,
  }
}

export const rupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0)
