import { useState } from 'react'
import { Play, Plus, Star, Trash2, Video, X } from 'lucide-react'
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
import FileDropzone, { UploadSpinner } from '../components/FileDropzone.jsx'
import { DIVISIONS, VIDEOS } from '../data/mock.js'
import ImageField from '../components/ImageField.jsx'
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage, insertRow, updateRow } from '../lib/db.js'
import { mapVideo } from '../lib/mappers.js'
import { FOLDER_VIDEO, formatFileSize, removeMediaByUrl, uploadMedia } from '../lib/storage.js'
import { MAX_UPLOAD_BYTES, MAX_VIDEO_SECONDS, prepareVideoForUpload } from '../lib/videoTrim.js'

const MAX_VIDEO_BYTES = 200 * 1024 * 1024

const emptyForm = { title: '', division: 'Yayasan', file: '', thumbnail: '', description: '' }

export default function Videos() {
  const { items, setItems } = useRows('videos', VIDEOS, mapVideo, {
    column: 'sort_order',
    ascending: true,
  })
  const [form, setForm] = useState(emptyForm)
  const [open, setOpen] = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const [playing, setPlaying] = useState(null)
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const openForm = () => {
    setForm(emptyForm)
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
    let prepared = null
    try {
      let videoFile = form.file.trim()
      if (file) {
        // Video lebih dari 2 menit dipotong ke 2 menit pertama sebelum diunggah.
        // Video yang masih di atas 48 MB ditolak, tidak diperkecil.
        prepared = await prepareVideoForUpload(file)
        uploaded = await uploadMedia(FOLDER_VIDEO, prepared.file)
        videoFile = uploaded.url
      }
      if (!videoFile) throw { message: 'Pilih file video atau isi path file terlebih dahulu.' }
      const row = await insertRow('videos', {
        title,
        division: form.division,
        file: videoFile,
        description: form.description,
        thumbnail: form.thumbnail || '',
        duration: '',
        sort_order: 0,
      })
      setItems((list) => [...list, mapVideo(row)])
      setOpen(false)
      setForm(emptyForm)
      setFile(null)
      toast(
        prepared?.trimmed
          ? `Video dipotong ke ${Math.round(MAX_VIDEO_SECONDS / 60)} menit, lalu diunggah.`
          : 'Video ditambahkan.',
      )
    } catch (error) {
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

  return (
    <div>
      <PageHeader
        title="Video Dokumentasi"
        description="Kelola video kegiatan per divisi. Video tampil di halaman /video website. Video bertanda VIDEO BERANDA tampil di beranda website."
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
            description="Tambahkan dokumentasi video kegiatan yayasan."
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
          {group.list.map((item) => (
            <Card key={item.id} className={`overflow-hidden ${item.featured ? 'ring-2 ring-amber-400' : ''}`}>
              <div className="relative flex aspect-video items-center justify-center bg-dark/90">
                {item.featured && (
                  <span className="absolute left-2 top-2 z-20 flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-dark shadow">
                    <Star size={10} className="fill-current" /> VIDEO BERANDA
                  </span>
                )}
                {item.thumbnail ? (
                  <button
                    type="button"
                    onClick={() => item.file && setPlaying(item)}
                    className="group absolute inset-0 block h-full w-full cursor-pointer"
                    aria-label={`Putar video ${item.title}`}
                  >
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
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
                <span className="absolute bottom-2 right-2 rounded-md bg-dark/70 px-2 py-0.5 text-[10px] text-white">
                  MP4
                </span>
              </div>
              <div className="p-4">
                <Badge tone="blue">{item.division}</Badge>
                <p className="mt-2 text-sm font-semibold text-dark">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-[11px] text-muted">{item.description}</p>
                <p className="mt-2 truncate text-[10px] text-slate-400">{item.file}</p>
                <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-border pt-3">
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
          ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={closeForm}
        title="Tambah Video"
        description="Pilih file video dari perangkat Anda, atau isi path file yang sudah ada."
        footer={
          <>
            <Button variant="secondary" onClick={closeForm} disabled={saving}>
              Batal
            </Button>
            <Button onClick={save} disabled={saving || (!file && !form.file.trim())}>
              {saving ? <UploadSpinner text="Mengunggah video..." /> : 'Tambah Video'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="File Video dari Perangkat"
            hint={`MP4/WebM, maks ${formatFileSize(MAX_VIDEO_BYTES)}. Video lebih dari ${Math.round(MAX_VIDEO_SECONDS / 60)} menit dipotong ke ${Math.round(MAX_VIDEO_SECONDS / 60)} menit pertama. Hasil potongan harus di bawah ${formatFileSize(MAX_UPLOAD_BYTES)}; video tidak diperkecil otomatis.`}
          >
            <FileDropzone
              accept="video/*"
              maxBytes={MAX_VIDEO_BYTES}
              label="Pilih video dari perangkat"
              hint={`MP4/WebM, maks ${formatFileSize(MAX_VIDEO_BYTES)}. Video panjang dipotong ke ${Math.round(MAX_VIDEO_SECONDS / 60)} menit. Ukuran akhir harus di bawah ${formatFileSize(MAX_UPLOAD_BYTES)}.`}
              previewKind="video"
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
          <Field label="Path File Video (bila tidak mengunggah file)" hint="Contoh: /Assets/pesantren/vidio/reuni.mp4">
            <Input
              value={form.file}
              onChange={(event) => setForm({ ...form, file: event.target.value })}
            />
          </Field>
          <Field label="Deskripsi">
            <Textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              rows={3}
            />
          </Field>
          <Field label="Gambar Sampul (opsional)" hint="Pilih foto dari Galeri. Bila kosong, frame pertama video dipakai sebagai gambar sampul.">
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
        {playing?.file && (
          <video
            key={playing.file}
            src={playing.file}
            controls
            autoPlay
            playsInline
            className="w-full max-h-[70vh] rounded-xl bg-black"
          />
        )}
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
