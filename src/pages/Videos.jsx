import { useState } from 'react'
import { Pencil, Play, Plus, Star, Trash2, Video, X } from 'lucide-react'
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
  Textarea,
  useToast,
} from '../components/ui.jsx'
import { DIVISIONS, VIDEOS } from '../data/mock.js'
import ImageField from '../components/ImageField.jsx'
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage, insertRow, updateRow } from '../lib/db.js'
import { mapVideo } from '../lib/mappers.js'
import { removeMediaByUrl } from '../lib/storage.js'
import { normalizeYouTubeUrl, youtubeEmbedUrl, youtubeThumbnailUrl } from '../lib/youtube.js'

const emptyForm = { title: '', url: '', division: 'Yayasan', thumbnail: '', description: '' }

export default function Videos() {
  const { items, setItems } = useRows('videos', VIDEOS, mapVideo, {
    column: 'sort_order',
    ascending: true,
  })
  const [form, setForm] = useState(emptyForm)
  const [open, setOpen] = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const [playing, setPlaying] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const openForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setOpen(true)
  }

  // Isi form dengan data kartu yang mau diubah.
  const openEdit = (item) => {
    setEditingId(item.id)
    setForm({
      title: item.title || '',
      url: item.file || '',
      division: item.division || 'Yayasan',
      thumbnail: item.thumbnail || '',
      description: item.description || '',
    })
    setOpen(true)
  }

  const closeForm = () => {
    if (saving) return
    setOpen(false)
    setEditingId(null)
  }

  const save = async () => {
    if (saving) return
    const editing = items.find((video) => video.id === editingId)
    const title = form.title.trim()
    const url = normalizeYouTubeUrl(form.url)
    // Video lama berisi path file MP4. Path itu boleh dipakai lagi tanpa diubah.
    const file =
      url || (editing && form.url.trim() === editing.file ? editing.file : '')
    if (!title) {
      toast('Isi judul video terlebih dahulu.')
      return
    }
    if (!file) {
      toast('URL YouTube tidak valid. Salin URL dari halaman video YouTube, lalu tempel di sini.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        title,
        division: form.division,
        file,
        description: form.description,
        thumbnail: form.thumbnail || '',
        duration: editing?.duration || '',
        sort_order: editing?.sortOrder || 0,
      }
      if (editing) {
        const row = await updateRow('videos', editing.id, payload)
        setItems((list) => list.map((video) => (video.id === editing.id ? mapVideo(row) : video)))
        toast('Video diperbarui.')
      } else {
        const row = await insertRow('videos', payload)
        setItems((list) => [...list, mapVideo(row)])
        toast('Video YouTube ditambahkan.')
      }
      setOpen(false)
      setEditingId(null)
      setForm(emptyForm)
    } catch (error) {
      toast(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  // Video beranda: satu video saja yang ditandai. Video lain dimatikan dulu.
  const setFeatured = async (item) => {
    const previous = items.filter((video) => video.featured && video.id !== item.id)
    const nextFeatured = !item.featured
    try {
      for (const video of previous) await updateRow('videos', video.id, { featured: false })
      const row = await updateRow('videos', item.id, { featured: nextFeatured })
      setItems((list) =>
        list.map((video) => {
          if (video.id === item.id) return mapVideo(row)
          if (previous.some((old) => old.id === video.id)) return { ...video, featured: false }
          return video
        }),
      )
      toast(nextFeatured ? 'Video tampil di beranda website.' : 'Video tidak lagi tampil di beranda.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const remove = async () => {
    const item = items.find((video) => video.id === confirmId)
    try {
      await deleteRow('videos', confirmId)
      // Hanya file lama di Storage yang dihapus. URL YouTube tidak disentuh.
      if (item) await removeMediaByUrl(item.file)
      setItems((list) => list.filter((video) => video.id !== confirmId))
      setConfirmId(null)
      toast('Video dihapus.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  // Kelompokkan kartu per divisi, sama seperti galeri foto.
  const divisionNames = [
    ...DIVISIONS,
    ...Array.from(new Set(items.map((item) => item.division).filter((name) => name && !DIVISIONS.includes(name)))),
  ]
  const groups = divisionNames
    .map((name) => ({ name, list: items.filter((item) => item.division === name) }))
    .filter((group) => group.list.length > 0)

  const playingEmbedUrl = playing ? youtubeEmbedUrl(playing.file) : ''

  return (
    <div>
      <PageHeader
        title="Video Dokumentasi"
        description="Kelola video kegiatan per divisi lewat URL YouTube. Video tampil di halaman /video website. Video bertanda VIDEO BERANDA tampil di beranda website."
        action={
          <Button onClick={openForm}>
            <Plus size={16} /> Tambah Video
          </Button>
        }
      />

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Video size={40} />}
            title="Belum ada video"
            description="Tambahkan dokumentasi video kegiatan yayasan dari YouTube."
          />
        </Card>
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <div key={group.name}>
              <div className="mb-4 flex items-end justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-dark">{group.name}</h2>
                <span className="text-xs text-muted">{group.list.length} video</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {group.list.map((item) => {
                  const thumbnail = item.thumbnail || youtubeThumbnailUrl(item.file)
                  const isYouTube = Boolean(youtubeEmbedUrl(item.file))
                  return (
                    <Card key={item.id} className={`overflow-hidden ${item.featured ? 'ring-2 ring-amber-400' : ''}`}>
                      <div className="relative flex aspect-video items-center justify-center bg-dark/90">
                        {item.featured && (
                          <span className="absolute left-2 top-2 z-20 flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-dark shadow">
                            <Star size={10} className="fill-current" /> VIDEO BERANDA
                          </span>
                        )}
                        {thumbnail ? (
                          <button
                            type="button"
                            onClick={() => setPlaying(item)}
                            className="group absolute inset-0 block h-full w-full cursor-pointer"
                            aria-label={`Putar video ${item.title}`}
                          >
                            <img src={thumbnail} alt={item.title} className="h-full w-full object-cover" />
                            <span className="absolute inset-0 flex items-center justify-center bg-dark/0 transition group-hover:bg-dark/20">
                              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-dark shadow transition group-hover:scale-105">
                                <Play size={18} />
                              </span>
                            </span>
                          </button>
                        ) : item.file ? (
                          <>
                            <video
                              src={item.file}
                              preload="metadata"
                              muted
                              playsInline
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => setPlaying(item)}
                              className="group absolute inset-0 flex h-full w-full items-center justify-center cursor-pointer"
                              aria-label={`Putar video ${item.title}`}
                            >
                              <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-dark shadow transition group-hover:scale-105">
                                <Play size={18} />
                              </span>
                            </button>
                          </>
                        ) : (
                          <Video size={30} className="text-white/50" />
                        )}
                        <span className="absolute bottom-2 right-2 z-20 rounded-md bg-dark/70 px-2 py-0.5 text-[10px] text-white">
                          {isYouTube ? 'YOUTUBE' : 'MP4'}
                        </span>
                      </div>
                      <div className="p-4">
                        <Badge tone="blue">{item.division}</Badge>
                        <p className="mt-2 text-sm font-semibold text-dark">{item.title}</p>
                        <p className="mt-1 line-clamp-2 text-[11px] text-muted">{item.description}</p>
                        <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-border pt-3">
                          <Button variant="secondary" size="sm" onClick={() => openEdit(item)}>
                            <Pencil size={13} /> Edit
                          </Button>
                          <Button
                            variant={item.featured ? 'warning' : 'secondary'}
                            size="sm"
                            onClick={() => setFeatured(item)}
                            title={item.featured ? 'Hapus tanda video beranda' : 'Tampilkan video ini di beranda website'}
                          >
                            <Star size={13} className={item.featured ? 'fill-current' : ''} />
                            {item.featured ? 'Lepas dari Beranda' : 'Jadikan Video Beranda'}
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => setConfirmId(item.id)}>
                            <Trash2 size={13} /> Hapus
                          </Button>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={closeForm}
        title={editingId !== null ? 'Edit Video' : 'Tambah Video'}
        description="Tempel URL video dari YouTube. Video tidak diunggah ke server."
        footer={
          <>
            <Button variant="secondary" onClick={closeForm} disabled={saving}>
              Batal
            </Button>
            <Button onClick={save} disabled={saving || !form.title.trim() || !form.url.trim()}>
              {saving ? 'Menyimpan...' : editingId !== null ? 'Simpan Perubahan' : 'Tambah Video'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="URL Video YouTube"
            hint="Contoh: https://www.youtube.com/watch?v=xxxxxxxxxxx atau https://youtu.be/xxxxxxxxxxx"
          >
            <Input
              value={form.url}
              onChange={(event) => setForm({ ...form, url: event.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </Field>
          <Field label="Judul Video">
            <Input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </Field>
          <Field label="Divisi">
            <Select
              value={form.division}
              onChange={(event) => setForm({ ...form, division: event.target.value })}
            >
              {DIVISIONS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </Field>
          <Field label="Deskripsi">
            <Textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              rows={3}
            />
          </Field>
          <Field
            label="Gambar Sampul (opsional)"
            hint="Pilih foto dari Galeri. Bila kosong, gambar sampul diambil dari YouTube."
          >
            <ImageField
              value={form.thumbnail || ''}
              onChange={(value) => setForm((current) => ({ ...current, thumbnail: value }))}
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={playing !== null}
        onClose={() => setPlaying(null)}
        title={playing?.title || 'Pratinjau video'}
        description={playing?.division || ''}
        wide
        footer={
          <Button variant="secondary" onClick={() => setPlaying(null)}>
            <X size={14} /> Tutup
          </Button>
        }
      >
        {playingEmbedUrl ? (
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
            <iframe
              src={playingEmbedUrl}
              title={playing?.title || 'Video YouTube'}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        ) : playing?.file ? (
          <video
            key={playing.file}
            src={playing.file}
            controls
            autoPlay
            playsInline
            className="w-full max-h-[70vh] rounded-xl bg-black"
          />
        ) : null}
      </Modal>

      <Modal
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        title="Hapus video?"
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
        <p className="text-sm text-muted">Video akan hilang dari halaman video website.</p>
      </Modal>
    </div>
  )
}
