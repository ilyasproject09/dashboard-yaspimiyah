import { useMemo, useState } from 'react'
import { Images, Search } from 'lucide-react'
import { Badge, Button, EmptyState, Input, Modal, Select } from './ui.jsx'
import { GALLERY, GALLERY_PHOTOS } from '../data/mock.js'
import { useRows } from '../lib/useRows.js'
import { mapGalleryDivision, mapGalleryPhoto } from '../lib/mappers.js'

// Pemilih foto dari Galeri: menampilkan semua foto yang sudah diunggah
// admin di halaman Galeri Foto, dikelompokkan per divisi. Klik satu foto
// untuk memilihnya. nilai (value) adalah URL/path foto terpilih saat ini.
export default function GalleryPhotoPicker({ value = '', onPick, onClose }) {
  const { items: divisions } = useRows('gallery_divisions', GALLERY, mapGalleryDivision, {
    column: 'sort_order',
    ascending: true,
  })
  const { items: photos } = useRows('gallery_photos', GALLERY_PHOTOS, mapGalleryPhoto, {
    column: 'sort_order',
    ascending: true,
  })
  const [search, setSearch] = useState('')
  const [division, setDivision] = useState('Semua')

  const filtered = useMemo(
    () =>
      photos.filter((photo) => {
        const matchDivision = division === 'Semua' || photo.division === division
        const matchSearch = photo.title.toLowerCase().includes(search.toLowerCase())
        return photo.src && matchDivision && matchSearch
      }),
    [photos, division, search],
  )

  const divisionName = (id) => divisions.find((item) => item.id === id)?.name || id

  return (
    <Modal
      open
      onClose={onClose}
      title="Pilih foto dari Galeri"
      description="Klik foto yang ingin dipakai. Foto diunggah dari halaman Galeri Foto."
      wide
      footer={
        <Button variant="secondary" onClick={onClose}>
          Batal
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-52 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul foto..."
              className="pl-9"
            />
          </div>
          <div className="w-44 shrink-0">
            <Select value={division} onChange={(event) => setDivision(event.target.value)}>
              <option>Semua</option>
              {divisions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {value && !filtered.some((photo) => photo.src === value) && (
          <p className="rounded-xl border border-border bg-bg-soft p-3">
            <span className="mb-2 block text-[11px] font-semibold text-muted">
              Foto terpilih saat ini (path lama, belum ada di Galeri):
            </span>
            <span className="flex items-center gap-3">
              <img
                src={value}
                alt="Foto terpilih"
                className="h-10 w-14 shrink-0 rounded object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = 'none'
                }}
              />
              <span className="min-w-0 truncate text-xs text-dark">{value}</span>
            </span>
          </p>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Images size={40} />}
            title="Belum ada foto di Galeri"
            description="Unggah foto terlebih dahulu di halaman Galeri Foto, lalu pilih foto itu di sini."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {filtered.map((photo) => {
              const selected = photo.src === value
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => onPick?.(photo.src)}
                  className={`overflow-hidden rounded-xl border text-left transition ${
                    selected
                      ? 'border-primary ring-2 ring-primary/30'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <img
                    src={photo.src}
                    alt={photo.title}
                    className="aspect-[4/3] w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                  <span className="block p-2.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-dark">{photo.title}</span>
                      {selected && <Badge tone="green">Terpilih</Badge>}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-muted">
                      {divisionName(photo.division)}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </Modal>
  )
}
