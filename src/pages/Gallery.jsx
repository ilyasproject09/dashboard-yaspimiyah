import { useMemo, useState } from 'react'
import { Eye, FolderInput, ImagePlus, Images, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  useToast,
} from '../components/ui.jsx'
import FileDropzone, { UploadSpinner } from '../components/FileDropzone.jsx'
import { GALLERY, GALLERY_PHOTOS } from '../data/mock.js'
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage, insertRow, updateRow } from '../lib/db.js'
import { mapGalleryDivision, mapGalleryPhoto } from '../lib/mappers.js'
import { FOLDER_PHOTO, formatFileSize, removeMediaByUrl, uploadMedia } from '../lib/storage.js'
import { isPhotoInUse } from '../lib/photoUsage.js'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024

const emptyForm = { division: 'yayasan', title: '', src: '' }

export default function Gallery() {
  const { items: divisions } = useRows('gallery_divisions', GALLERY, mapGalleryDivision, {
    column: 'sort_order',
    ascending: true,
  })
  const { items: photos, setItems: setPhotos } = useRows('gallery_photos', GALLERY_PHOTOS, mapGalleryPhoto, {
    column: 'sort_order',
    ascending: true,
  })
  const [active, setActive] = useState(GALLERY[0].id)
  const [form, setForm] = useState(emptyForm)
  const [open, setOpen] = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const [movePhoto, setMovePhoto] = useState(null)
  const [moveTarget, setMoveTarget] = useState('')
  const [moving, setMoving] = useState(false)
  const [previewPhoto, setPreviewPhoto] = useState(null)
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const current = divisions.find((item) => item.id === active)
  const list = useMemo(
    () => photos.filter((photo) => photo.division === active),
    [photos, active],
  )

  const openForm = () => {
    setForm({ ...emptyForm, division: active })
    setFile(null)
    setOpen(true)
  }

  const closeForm = () => {
    if (saving) return
    setOpen(false)
    setFile(null)
  }

  const save = async () => {
    if (saving) return
    const title = form.title.trim() || file?.name.replace(/\.[^.]+$/, '') || ''
    if (!title) return
    setSaving(true)
    let uploaded = null
    try {
      let src = form.src.trim()
      if (file) {
        uploaded = await uploadMedia(FOLDER_PHOTO, file)
        src = uploaded.url
      }
      if (!src) throw { message: 'Pilih file foto atau isi path gambar terlebih dahulu.' }
      const row = await insertRow('gallery_photos', {
        division_id: form.division,
        title,
        description: '',
        src,
        sort_order: 0,
      })
      setPhotos((items) => [...items, mapGalleryPhoto(row)])
      setOpen(false)
      setForm({ ...emptyForm, division: active })
      setFile(null)
      toast(uploaded ? 'Foto diunggah dari perangkat dan ditambahkan.' : 'Foto ditambahkan ke galeri.')
    } catch (error) {
      // File sudah terlanjur terunggah tapi baris gagal dibuat: buang supaya tidak menumpuk.
      if (uploaded) {
        try {
          await removeMediaByUrl(uploaded.url)
        } catch {
          // diamkan: file yatim tidak tampil di website mana pun
        }
      }
      toast(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const doMove = async () => {
    if (moving || !movePhoto) return
    const target = divisions.find((item) => item.id === moveTarget)
    if (!target) return
    if (target.id === movePhoto.division) {
      setMovePhoto(null)
      toast('Foto sudah berada di divisi ini.')
      return
    }
    setMoving(true)
    try {
      const row = await updateRow('gallery_photos', movePhoto.id, { division_id: target.id })
      const mapped = mapGalleryPhoto(row)
      setPhotos((items) => items.map((item) => (item.id === movePhoto.id ? mapped : item)))
      setMovePhoto(null)
      toast(`Foto dipindahkan ke ${target.name}.`)
    } catch (error) {
      toast(errorMessage(error))
    } finally {
      setMoving(false)
    }
  }

  const remove = async () => {
    const photo = photos.find((item) => item.id === confirmId)
    // Foto terpusat di Galeri dan bisa dipakai halaman lain (pengurus,
    // berita, unit, dll). Bila masih dipakai, jangan hapus dulu.
    if (photo?.src && (await isPhotoInUse(photo.src))) {
      setConfirmId(null)
      toast('Foto ini masih dipakai di halaman lain. Ganti dulu foto di halaman itu, baru foto ini bisa dihapus.')
      return
    }
    try {
      await deleteRow('gallery_photos', confirmId)
      if (photo) await removeMediaByUrl(photo.src)
      setPhotos((items) => items.filter((item) => item.id !== confirmId))
      setConfirmId(null)
      toast('Foto dihapus dari galeri.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Galeri Foto"
        description="Satu-satunya tempat unggah foto dari perangkat. Atur foto per divisi. Foto yang aktif tampil di halaman /galeri website, dan foto ini juga dipilih di halaman lain (struktur, berita, unit, dll)."
        action={
          <Button onClick={openForm}>
            <ImagePlus size={16} /> Unggah Foto
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <Card className="h-fit p-2">
          {divisions.map((division) => {
            const count = photos.filter((photo) => photo.division === division.id).length
            return (
              <button
                key={division.id}
                type="button"
                onClick={() => setActive(division.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  active === division.id
                    ? 'bg-primary text-white'
                    : 'text-dark hover:bg-bg-soft'
                }`}
              >
                <span>{division.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active === division.id ? 'bg-white/20' : 'bg-bg-soft text-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="font-bold text-dark">{current?.name}</h2>
              <p className="text-xs text-muted">{list.length} foto di divisi ini</p>
            </div>
            <Badge tone="green">Tampil di website</Badge>
          </div>

          {list.length === 0 ? (
            <EmptyState
              icon={<Images size={40} />}
              title="Belum ada foto"
              description="Unggah foto pertama untuk divisi ini."
            />
          ) : (
            <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((photo) => (
                <div key={photo.id} className="overflow-hidden rounded-xl border border-border">
                  <button
                    type="button"
                    onClick={() => photo.src && setPreviewPhoto(photo)}
                    className="group relative block w-full cursor-pointer"
                    aria-label={`Lihat pratinjau ${photo.title}`}
                  >
                    <div className="flex aspect-[4/3] items-center justify-center bg-bg-soft">
                      {photo.src ? (
                        <img
                          src={photo.src}
                          alt={photo.title}
                          className="h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                      ) : (
                        <div className="px-3 text-center">
                          <Images size={26} className="mx-auto text-slate-300" />
                          <p className="mt-2 text-[10px] text-muted break-all">{photo.src}</p>
                        </div>
                      )}
                    </div>
                    {photo.src && (
                      <span className="absolute inset-0 flex items-center justify-center bg-dark/0 opacity-0 group-hover:bg-dark/30 group-hover:opacity-100 transition">
                        <Eye size={20} className="text-white" />
                      </span>
                    )}
                  </button>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <p className="truncate text-xs font-semibold text-dark">{photo.title}</p>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMovePhoto(photo)
                          setMoveTarget(divisions.find((item) => item.id !== photo.division)?.id || photo.division)
                        }}
                        className="rounded-lg p-1.5 text-primary hover:bg-primary/10"
                        aria-label="Pindahkan lokasi foto"
                        title="Pindahkan lokasi"
                      >
                        <FolderInput size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(photo.id)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        aria-label="Hapus foto"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={open}
        onClose={closeForm}
        title="Unggah Foto Galeri"
        description="Pilih foto dari perangkat Anda, atau isi path gambar yang sudah ada."
        footer={
          <>
            <Button variant="secondary" onClick={closeForm} disabled={saving}>
              Batal
            </Button>
            <Button onClick={save} disabled={saving || (!file && !form.src.trim())}>
              {saving ? <UploadSpinner text="Mengunggah foto..." /> : 'Tambah Foto'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Foto dari Perangkat"
            hint={`JPG, PNG, WebP, maks ${formatFileSize(MAX_IMAGE_BYTES)}.`}
          >
            <FileDropzone
              accept="image/*"
              maxBytes={MAX_IMAGE_BYTES}
              label="Pilih foto dari perangkat"
              hint={`Maks ${formatFileSize(MAX_IMAGE_BYTES)}`}
              previewKind="image"
              disabled={saving}
              onFile={(picked) => {
                setFile(picked)
                if (!form.title.trim()) {
                  setForm((currentForm) => ({
                    ...currentForm,
                    title: picked.name.replace(/\.[^.]+$/, ''),
                  }))
                }
              }}
              onClear={() => setFile(null)}
            />
          </Field>
          <Field label="Divisi">
            <Select
              value={form.division}
              onChange={(event) => setForm({ ...form, division: event.target.value })}
            >
              {divisions.map((division) => (
                <option key={division.id} value={division.id}>
                  {division.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Judul Foto">
            <Input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Contoh: Kegiatan Belajar"
            />
          </Field>
          <Field label="Path Gambar (bila tidak mengunggah file)" hint="Contoh: /Assets/tk-kober/tk1.png">
            <Input
              value={form.src}
              onChange={(event) => setForm({ ...form, src: event.target.value })}
              placeholder="/Assets/..."
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={movePhoto !== null}
        onClose={() => !moving && setMovePhoto(null)}
        title="Pindahkan lokasi foto"
        description={movePhoto ? movePhoto.title : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setMovePhoto(null)} disabled={moving}>
              Batal
            </Button>
            <Button onClick={doMove} disabled={moving}>
              {moving ? 'Memindahkan...' : 'Pindahkan'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Pilih divisi tujuan. Foto hanya berpindah tempat di galeri. Foto tetap bisa dipilih di halaman lain dan file foto tidak berubah.
          </p>
          <Field label="Pindahkan ke divisi">
            <Select
              value={moveTarget}
              onChange={(event) => setMoveTarget(event.target.value)}
              disabled={moving}
            >
              {divisions.map((division) => (
                <option key={division.id} value={division.id} disabled={division.id === movePhoto?.division}>
                  {division.name}{division.id === movePhoto?.division ? ' (lokasi sekarang)' : ''}
                </option>
              ))}
            </Select>
          </Field>
          {movePhoto?.src && (
            <img
              src={movePhoto.src}
              alt={movePhoto.title}
              className="h-32 w-full rounded-xl border border-border object-cover"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
          )}
        </div>
      </Modal>

      <Modal
        open={previewPhoto !== null}
        onClose={() => setPreviewPhoto(null)}
        title={previewPhoto?.title || 'Pratinjau foto'}
        description={previewPhoto ? current?.name : ''}
        wide
      >
        {previewPhoto?.src && (
          <img
            src={previewPhoto.src}
            alt={previewPhoto.title}
            className="w-full max-h-[70vh] rounded-xl object-contain bg-dark"
          />
        )}
      </Modal>

      <Modal
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        title="Hapus foto?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmId(null)}>
              Batal
            </Button>
            <Button variant="danger" onClick={remove}>
              Ya, hapus
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Foto akan hilang dari galeri website. Bila foto ini masih dipakai di halaman lain, penghapusan akan ditolak.</p>
      </Modal>
    </div>
  )
}
