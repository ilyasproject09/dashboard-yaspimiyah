import { useState } from 'react'
import { Play, Plus, Trash2, Video, X } from 'lucide-react'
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
import { deleteRow, errorMessage, insertRow } from '../lib/db.js'
import { mapVideo } from '../lib/mappers.js'
import { FOLDER_VIDEO, formatFileSize, removeMediaByUrl, uploadMedia } from '../lib/storage.js'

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
    try {
      let videoFile = form.file.trim()
      if (file) {
        uploaded = await uploadMedia(FOLDER_VIDEO, file)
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
      toast(uploaded ? 'Video diunggah dari perangkat dan ditambahkan.' : 'Video ditambahkan.')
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

  return (
    <div>
      <PageHeader
        title="Video Dokumentasi"
        description="Kelola video kegiatan. Video tampil di halaman /video website."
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
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <div className="relative flex aspect-video items-center justify-center bg-dark/90">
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
                <div className="mt-3 flex justify-end border-t border-border pt-3">
                  <Button variant="danger" size="sm" onClick={() => setConfirmId(item.id)}>
                    <Trash2 size={13} /> Hapus
                  </Button>
                </div>
              </div>
            </Card>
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
            hint={`MP4/WebM, maks ${formatFileSize(MAX_VIDEO_BYTES)}. Video besar butuh waktu unggah lebih lama.`}
          >
            <FileDropzone
              accept="video/*"
              maxBytes={MAX_VIDEO_BYTES}
              label="Pilih video dari perangkat"
              hint={`MP4/WebM, maks ${formatFileSize(MAX_VIDEO_BYTES)}`}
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
