import { useEffect, useId, useRef, useState } from 'react'
import { FileUp, Loader2, UploadCloud, X } from 'lucide-react'
import { formatFileSize } from '../lib/storage.js'

// Pilih file dari perangkat (klik atau seret-jatuhkan) dengan preview.
// accept: string accept input file. maxBytes: batas ukuran dalam byte.
// onFile(file): dipanggil saat file valid dipilih. onClear: dipanggil saat preview dibuang.
export default function FileDropzone({
  accept = 'image/*',
  maxBytes,
  hint,
  label = 'Pilih file dari perangkat',
  onFile,
  onClear,
  previewKind = 'image',
  disabled = false,
}) {
  const inputId = useId()
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => {
    if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl)
  }, [file?.previewUrl])

  const pick = (picked) => {
    if (disabled || !picked?.length) return
    const chosen = picked[0]
    setError('')
    if (maxBytes && chosen.size > maxBytes) {
      setError(`Ukuran file ${formatFileSize(chosen.size)}. Batasnya ${formatFileSize(maxBytes)}.`)
      return
    }
    if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl)
    setFile({
      raw: chosen,
      name: chosen.name,
      size: chosen.size,
      previewUrl: URL.createObjectURL(chosen),
    })
    onFile?.(chosen)
  }

  const clear = () => {
    setError('')
    if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl)
    setFile(null)
    if (inputRef.current) inputRef.current.value = ''
    onClear?.()
  }

  const border = dragging
    ? 'border-primary bg-primary/5'
    : 'border-dashed border-slate-300 hover:border-primary hover:bg-bg-soft'

  return (
    <div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => pick(event.target.files)}
      />
      {!file ? (
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            pick(event.dataTransfer.files)
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 px-5 py-8 text-center transition ${border} ${disabled ? 'pointer-events-none opacity-50' : ''}`}
        >
          <UploadCloud size={34} className="text-primary" />
          <span className="mt-2 text-sm font-semibold text-dark">{label}</span>
          <span className="mt-1 text-xs text-muted">atau seret file ke sini</span>
          {hint && <span className="mt-2 text-[11px] text-muted">{hint}</span>}
        </label>
      ) : (
        <div className="rounded-2xl border border-border bg-bg-soft p-3">
          <div className="flex items-center gap-3">
            {previewKind === 'image' && file.previewUrl ? (
              <img
                src={file.previewUrl}
                alt="Pratinjau"
                className="h-16 w-20 shrink-0 rounded-lg object-cover"
              />
            ) : previewKind === 'video' && file.previewUrl ? (
              <video
                src={file.previewUrl}
                controls
                muted
                playsInline
                preload="metadata"
                className="h-20 w-28 shrink-0 rounded-lg bg-dark object-contain"
              />
            ) : (
              <span className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg bg-dark text-white">
                <FileUp size={20} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-dark">{file.name}</p>
              <p className="text-xs text-muted">{formatFileSize(file.size)}</p>
            </div>
            <button
              type="button"
              onClick={clear}
              disabled={disabled}
              className="shrink-0 rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50"
              aria-label="Buang file"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}

// Indikator kecil untuk teks tombol saat unggah berjalan.
export function UploadSpinner({ text }) {
  return (
    <>
      <Loader2 size={16} className="animate-spin" /> {text || 'Mengunggah...'}
    </>
  )
}
