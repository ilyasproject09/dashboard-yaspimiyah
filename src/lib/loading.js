// Keadaan loading global untuk proses async (database, storage, auth).
// Overlay membaca store ini agar satu tampilan loading muncul di semua halaman.
// Proses yang bertumpuk dihitung: overlay tetap tampil sampai semua selesai.
let active = 0
let message = ''
// Objek snapshot harus tetap sama selama nilai tidak berubah.
// React membandingkan hasil getSnapshot; objek baru tiap panggil membuat loop tak berujung.
let snapshot = { loading: false, message: '' }
const listeners = new Set()

const emit = () => {
  snapshot = { loading: active > 0, message }
  listeners.forEach((listener) => listener(snapshot))
}

export function subscribeLoading(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getLoadingState() {
  return snapshot
}

export function startLoading(text = 'Memuat...') {
  active += 1
  message = text
  emit()
  return () => stopLoading()
}

export function stopLoading() {
  if (active > 0) active -= 1
  if (active === 0) message = ''
  emit()
}

export async function withLoading(text, task) {
  const stop = startLoading(text)
  try {
    return await task()
  } finally {
    stop()
  }
}
