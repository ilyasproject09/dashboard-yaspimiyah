import { useState } from 'react'
import { Blocks, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Textarea,
  useToast,
} from '../components/ui.jsx'
import { FACILITIES } from '../data/mock.js'
import ImageField from '../components/ImageField.jsx'
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage, insertRow, updateRow } from '../lib/db.js'
import { mapFacility } from '../lib/mappers.js'

const emptyForm = { title: '', text: '', image: '' }

export default function Facilities() {
  const fallback = FACILITIES.map((item, index) => ({
    ...item,
    text:
      [
        'Ruangan belajar yang bersih, nyaman, dan mendukung kegiatan pembelajaran aktif.',
        'Mendukung pembelajaran teknologi dan keterampilan digital siswa.',
        'Koleksi buku yang lengkap untuk menunjang literasi dan wawasan peserta didik.',
        'Tempat ibadah yang nyaman sebagai sarana pembinaan spiritual.',
        'Mendukung aktivitas olahraga, ekstrakurikuler, dan kegiatan siswa.',
        'Area parkir yang aman dan nyaman untuk kendaraan pengunjung maupun tenaga pendidik.',
      ][index] || '',
  }))
  const { items, setItems } = useRows('facilities', fallback, mapFacility, {
    column: 'sort_order',
    ascending: true,
  })
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [confirmId, setConfirmId] = useState(null)
  const [pendingPhoto, setPendingPhoto] = useState(null)
  const toast = useToast()

  const openCreate = () => {
    setEditing('new')
    setForm(emptyForm)
    setPendingPhoto(null)
  }

  const openEdit = (item) => {
    setEditing(item.id)
    setForm(item)
    setPendingPhoto(null)
  }

  const closeModal = () => {
    setEditing(null)
    setPendingPhoto(null)
  }

  const handlePhotoSelected = async (url) => {
    setForm((current) => ({ ...current, image: url }))
    if (editing === 'new' || editing === null) {
      setPendingPhoto(url)
      return
    }
    try {
      const payload = { title: form.title, text: form.text || '', image: url, sort_order: 0 }
      const row = await updateRow('facilities', editing, payload)
      setItems((list) => list.map((item) => (item.id === editing ? mapFacility(row) : item)))
      toast('Foto tersimpan ke database.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const save = async () => {
    if (!form.title.trim()) return
    const payload = { title: form.title, text: form.text || '', image: form.image || '', sort_order: 0 }
    try {
      if (editing === 'new') {
        const row = await insertRow('facilities', payload)
        setItems((list) => [...list, mapFacility(row)])
        toast('Fasilitas ditambahkan.')
      } else {
        const row = await updateRow('facilities', editing, payload)
        setItems((list) => list.map((item) => (item.id === editing ? mapFacility(row) : item)))
        toast('Perubahan fasilitas disimpan.')
      }
      setEditing(null)
    } catch (error) {
      toast(errorMessage(error))
    }
    setPendingPhoto(null)
  }

  const remove = async () => {
    try {
      await deleteRow('facilities', confirmId)
      setItems((list) => list.filter((item) => item.id !== confirmId))
      setConfirmId(null)
      toast('Fasilitas dihapus.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Fasilitas"
        description="Daftar fasilitas yayasan yang tampil di beranda dan halaman profil."
        action={
          <Button onClick={openCreate}>
            <Plus size={16} /> Tambah Fasilitas
          </Button>
        }
      />

      {items.length === 0 ? (
        <Card>
          <EmptyState icon={<Blocks size={40} />} title="Belum ada fasilitas" />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                  <Blocks size={18} />
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>
                    <Pencil size={14} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmId(item.id)}>
                    <Trash2 size={14} className="text-red-500" />
                  </Button>
                </div>
              </div>
              <h2 className="mt-3 text-sm font-bold text-dark">{item.title}</h2>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-muted">{item.text}</p>
              {item.image && (
                <img
                  src={item.image}
                  alt={item.title}
                  className="mt-3 h-28 w-full rounded-lg object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
              )}
              <p className="mt-3 truncate text-[10px] text-slate-400">{item.image}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        onClose={closeModal}
        title={editing === 'new' ? 'Tambah Fasilitas' : 'Ubah Fasilitas'}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Batal
            </Button>
            <Button onClick={save}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Nama Fasilitas">
            <Input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </Field>
          <Field label="Deskripsi">
            <Textarea
              value={form.text}
              onChange={(event) => setForm({ ...form, text: event.target.value })}
              rows={3}
            />
          </Field>
          <Field label="Foto Fasilitas" hint="Pilih foto yang sudah diunggah di halaman Galeri Foto.">
            {pendingPhoto ? (
              <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">
                Foto dari Galeri sudah dipilih, tapi belum tersimpan ke database. Klik Simpan untuk menyimpan fasilitas baru beserta fotonya.
              </p>
            ) : null}
            <ImageField
              value={form.image || ''}
              onChange={(value) => setForm((current) => ({ ...current, image: value }))}
              onSelected={handlePhotoSelected}
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        title="Hapus fasilitas?"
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
        <p className="text-sm text-muted">Fasilitas akan hilang dari halaman website.</p>
      </Modal>
    </div>
  )
}
