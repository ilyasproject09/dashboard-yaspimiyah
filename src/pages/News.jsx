import { useMemo, useState } from 'react'
import { Eye, Newspaper, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  dateLabel,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  useToast,
} from '../components/ui.jsx'
import { CATEGORIES_NEWS, NEWS } from '../data/mock.js'
import ImageField from '../components/ImageField.jsx'
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage, insertRow, updateRow } from '../lib/db.js'
import { mapNews, slugify, toNewsRow } from '../lib/mappers.js'

const emptyForm = {
  title: '',
  category: 'Pendidikan',
  author: 'Sekretariat',
  date: new Date().toISOString().slice(0, 10),
  status: 'draft',
  excerpt: '',
}

export default function News() {
  const { items, setItems } = useRows('news', NEWS, mapNews, { column: 'date', ascending: false })
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua')
  const [status, setStatus] = useState('Semua')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [confirmId, setConfirmId] = useState(null)
  const [pendingPhoto, setPendingPhoto] = useState(null)
  const toast = useToast()

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchSearch =
          item.title.toLowerCase().includes(search.toLowerCase()) ||
          item.author.toLowerCase().includes(search.toLowerCase())
        const matchCategory = category === 'Semua' || item.category === category
        const matchStatus = status === 'Semua' || item.status === status.toLowerCase()
        return matchSearch && matchCategory && matchStatus
      }),
    [items, search, category, status],
  )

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

  // Foto dipilih dari Galeri. Untuk berita yang sudah ada, foto langsung
  // disimpan. Berita baru menunggu tombol Simpan.
  const handlePhotoSelected = async (url) => {
    setForm((current) => ({ ...current, image: url }))
    if (editing === 'new' || editing === null) {
      setPendingPhoto(url)
      return
    }
    try {
      const row = await updateRow('news', editing, toNewsRow({ ...form, image: url }))
      setItems((list) => list.map((item) => (item.id === editing ? mapNews(row) : item)))
      toast('Foto tersimpan ke database.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const save = async () => {
    if (!form.title.trim()) return
    try {
      if (editing === 'new') {
        const row = await insertRow('news', {
          ...toNewsRow({ ...form, slug: slugify(form.title), views: 0 }),
        })
        setItems((list) => [mapNews(row), ...list])
        toast('Berita baru ditambahkan sebagai draft.')
      } else {
        const row = await updateRow('news', editing, toNewsRow(form))
        setItems((list) => list.map((item) => (item.id === editing ? mapNews(row) : item)))
        toast('Perubahan berita disimpan.')
      }
      setEditing(null)
    } catch (error) {
      toast(errorMessage(error))
    }
    setPendingPhoto(null)
  }

  const remove = async () => {
    try {
      await deleteRow('news', confirmId)
      setItems((list) => list.filter((item) => item.id !== confirmId))
      setConfirmId(null)
      toast('Berita dihapus.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Berita"
        description="Kelola artikel berita yayasan. Berita terbit langsung tampil di halaman /berita website."
        action={
          <Button onClick={openCreate}>
            <Plus size={16} /> Tulis Berita
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap gap-3 border-b border-border p-4">
          <div className="relative min-w-56 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul atau penulis..."
              className="pl-9"
            />
          </div>
          <div className="w-40 shrink-0">
            <Select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option>Semua</option>
              {CATEGORIES_NEWS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </div>
          <div className="w-40 shrink-0">
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option>Semua</option>
              <option>Terbit</option>
              <option>Draft</option>
            </Select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Newspaper size={40} />}
            title="Tidak ada berita"
            description="Ubah kata kunci pencarian atau tambahkan berita baru."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-bg-soft text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Judul</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Tanggal</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Dibaca</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-bg-soft/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-dark">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted">{item.author}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="blue">{item.category}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted">
                      {dateLabel(item.date)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={item.status === 'published' ? 'green' : 'yellow'}>
                        {item.status === 'published' ? 'Terbit' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Eye size={13} /> {item.views.toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>
                          <Pencil size={14} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmId(item.id)}>
                          <Trash2 size={14} className="text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={editing !== null}
        onClose={closeModal}
        title={editing === 'new' ? 'Tulis Berita Baru' : 'Ubah Berita'}
        description="Isi data berita. Semua kolom bertanda judul wajib diisi."
        wide
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Batal
            </Button>
            <Button onClick={save}>{editing === 'new' ? 'Tambah Berita' : 'Simpan Perubahan'}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Judul Berita" className="sm:col-span-2">
            <Input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Judul berita"
            />
          </Field>
          <Field label="Kategori">
            <Select
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
            >
              {CATEGORIES_NEWS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </Field>
          <Field label="Penulis">
            <Input
              value={form.author}
              onChange={(event) => setForm({ ...form, author: event.target.value })}
            />
          </Field>
          <Field label="Tanggal">
            <Input
              type="date"
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
            />
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
            >
              <option value="draft">Draft</option>
              <option value="published">Terbit</option>
            </Select>
          </Field>
          <Field label="Ringkasan" hint="Tampil di daftar berita dan hasil pencarian." className="sm:col-span-2">
            <Textarea
              value={form.excerpt}
              onChange={(event) => setForm({ ...form, excerpt: event.target.value })}
              rows={3}
            />
          </Field>
          <Field label="Isi Berita" hint="Satu paragraf per baris. Tampil di halaman detail berita." className="sm:col-span-2">
            <Textarea
              rows={6}
              value={(form.content || []).join('\n')}
              onChange={(event) =>
                setForm({
                  ...form,
                  content: event.target.value.split('\n').filter((line) => line.trim()),
                })
              }
              placeholder="Tulis isi berita..."
            />
          </Field>
          <Field label="Gambar Utama" hint="Pilih foto yang sudah diunggah di halaman Galeri Foto." className="sm:col-span-2">
            {pendingPhoto ? (
              <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">
                Foto dari Galeri sudah dipilih, tapi belum tersimpan ke database. Klik Tambah Berita untuk menyimpan berita baru beserta fotonya.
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
        title="Hapus berita?"
        description="Berita yang dihapus tidak bisa dikembalikan."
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
        <p className="text-sm text-muted">
          Berita akan hilang dari website publik setelah perubahan disimpan.
        </p>
      </Modal>
    </div>
  )
}
