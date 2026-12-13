import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Images, X } from 'lucide-react'
import { Button, Input } from './ui.jsx'
import GalleryPhotoPicker from './GalleryPhotoPicker.jsx'

// Kolom foto terpusat: foto TIDAK diunggah dari perangkat di sini.
// Admin mengunggah foto terlebih dahulu di halaman Galeri Foto, lalu
// foto dipilih dari galeri lewat tombol "Pilih foto dari Galeri".
// value: URL/path foto saat ini. onChange(url): dipanggil saat foto
// dipilih, dihapus, atau path diketik manual (untuk path lama /Assets/...).
// onSelected(url): opsi, dipanggil setelah foto dipilih dari galeri agar
// induk bisa langsung menyimpan URL ke database (auto-simpan) atau
// menandainya sebagai belum tersimpan.
// noneLabel: teks saat belum ada foto.
export default function ImageField({
  value = '',
  onChange,
  noneLabel = 'Belum ada foto',
  disabled = false,
  onSelected,
}) {
  const [pickerOpen, setPickerOpen] = useState(false)

  const pickFromGallery = (url) => {
    setPickerOpen(false)
    onChange?.(url)
    onSelected?.(url)
  }

  const clearPhoto = () => {
    onChange?.('')
    onSelected?.('')
  }

  return (
    <div className="space-y-3">
      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-border bg-bg-soft">
          <img
            src={value}
            alt="Foto saat ini"
            className="h-40 w-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = 'none'
            }}
          />
          <button
            type="button"
            onClick={clearPhoto}
            disabled={disabled}
            className="absolute right-2 top-2 rounded-lg bg-white/90 p-1.5 text-red-500 shadow hover:bg-white disabled:opacity-50"
            aria-label="Hapus foto"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border bg-bg-soft px-3 py-2.5 text-xs text-muted">
          {noneLabel}
        </p>
      )}

      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={() => setPickerOpen(true)}
        disabled={disabled}
      >
        <Images size={16} /> Pilih foto dari Galeri
      </Button>
      <p className="text-[11px] text-muted">
        Belum ada foto? Unggah dulu di halaman <Link to="/galeri" className="font-semibold text-primary hover:underline">Galeri Foto</Link>.
      </p>

      <div>
        <p className="mb-1.5 text-[11px] font-semibold text-muted">atau ketik path gambar lama</p>
        <Input
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          placeholder="/Assets/..."
          disabled={disabled}
        />
      </div>

      {pickerOpen && (
        <GalleryPhotoPicker
          value={value}
          onPick={pickFromGallery}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  )
}
