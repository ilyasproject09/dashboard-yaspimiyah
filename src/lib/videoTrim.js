// Siapkan video sebelum diunggah:
// 1. Video lebih dari 2 menit dipotong ke 2 menit pertama tanpa encode ulang.
// 2. Video yang masih di atas batas ukuran Supabase ditolak, bukan diperkecil.
// ffmpeg dimuat dari internet hanya saat video perlu dipotong.
import { withLoading } from './loading.js'

export const MAX_VIDEO_SECONDS = 120

// Supabase paket Free menolak file di atas 50 MB. Pakai 48 MB agar aman.
export const MAX_UPLOAD_BYTES = 48 * 1024 * 1024

// Worker ffmpeg berjalan sebagai modul, jadi pakai build ESM dari core.
const CORE_BASE = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm'

// Batas waktu pemotongan, supaya proses tidak menggantung selamanya.
const COPY_TIMEOUT_MS = 90 * 1000

const formatMb = (bytes) => `${Math.round(bytes / 1024 / 1024)} MB`

const sizeMessage = (maxBytes) =>
  `Ukuran video melebihi batas ${formatMb(maxBytes)}. Pilih video yang lebih kecil atau lebih pendek. Video tidak diperkecil otomatis.`

// Ambil durasi video dari file yang dipilih pengguna.
export function getVideoDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      video.removeAttribute('src')
      URL.revokeObjectURL(url)
      resolve(Number.isFinite(value) && value > 0 ? value : 0)
    }
    video.onloadedmetadata = () => finish(video.duration)
    video.onerror = () => finish(0)
    // Browser tidak selalu memberi kabar untuk codec yang tidak didukung.
    const timer = setTimeout(() => finish(0), 8000)
    video.src = url
  })
}

function outputName(name = 'video.mp4') {
  const base = name.replace(/\.[^.]+$/, '') || 'video'
  return `${base}-siap-unggah.mp4`
}

// Salinan tanpa encode hanya aman untuk MP4 (H.264/AAC).
function canCopyTrim(file) {
  const type = (file.type || '').toLowerCase()
  const name = (file.name || '').toLowerCase()
  return type === 'video/mp4' || type === 'video/quicktime' || name.endsWith('.mp4') || name.endsWith('.mov')
}

async function loadFFmpeg() {
  const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
    import('@ffmpeg/ffmpeg'),
    import('@ffmpeg/util'),
  ])
  const ffmpeg = new FFmpeg()
  await ffmpeg.load({
    coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
  })
  return ffmpeg
}

// Jalankan ffmpeg dengan batas waktu.
function execWithTimeout(ffmpeg, args, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject({ message: 'Pemotongan video melebihi batas waktu. Coba lagi atau pakai video yang lebih pendek.' }),
      ms,
    )
    ffmpeg.exec(args).then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

// Kembalikan file siap unggah. Video yang terlalu besar ditolak.
export async function prepareVideoForUpload(
  file,
  maxSeconds = MAX_VIDEO_SECONDS,
  maxBytes = MAX_UPLOAD_BYTES,
) {
  const duration = await getVideoDuration(file)
  const tooLong = duration > maxSeconds + 0.5

  if (!tooLong) {
    if (file.size > maxBytes) throw { message: sizeMessage(maxBytes) }
    return { file, trimmed: false, duration }
  }

  if (!canCopyTrim(file)) {
    throw {
      message: `Video lebih dari ${Math.round(maxSeconds / 60)} menit dan formatnya tidak bisa dipotong cepat. Simpan video sebagai MP4, lalu unggah lagi.`,
    }
  }

  return withLoading('Memotong video...', async () => {
    const { fetchFile } = await import('@ffmpeg/util')
    const ffmpeg = await loadFFmpeg()
    const input = 'input-video'
    const output = 'output-video.mp4'

    try {
      await ffmpeg.writeFile(input, await fetchFile(file))
      await execWithTimeout(
        ffmpeg,
        [
          '-i', input,
          '-t', String(maxSeconds),
          '-c', 'copy',
          '-movflags', '+faststart',
          '-y', output,
        ],
        COPY_TIMEOUT_MS,
      )
      const data = await ffmpeg.readFile(output)
      const bytes = data instanceof Uint8Array ? data : new Uint8Array()
      const blob = new Blob([bytes], { type: 'video/mp4' })
      if (blob.size > maxBytes) throw { message: sizeMessage(maxBytes) }
      return {
        file: new File([blob], outputName(file.name), { type: 'video/mp4' }),
        trimmed: true,
        duration,
      }
    } catch (error) {
      if (error && error.message) throw error
      throw {
        message: 'Video gagal dipotong. Periksa koneksi internet, lalu coba unggah lagi.',
      }
    } finally {
      for (const name of [input, output]) {
        try {
          await ffmpeg.deleteFile(name)
        } catch {
          // diamkan: file sementara di memori browser
        }
      }
      try {
        ffmpeg.terminate()
      } catch {
        // diamkan: worker sudah berhenti
      }
    }
  })
}
