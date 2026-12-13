import { useMemo, useState } from 'react'
import { CalendarDays, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react'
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
import { ACTIVITIES, CATEGORIES_ACTIVITY, DIVISIONS } from '../data/mock.js'
import ImageField from '../components/ImageField.jsx'
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage, insertRow, updateRow } from '../lib/db.js'
import { mapActivity, slugify, toActivityRow } from '../lib/mappers.js'

const emptyForm = {
  title: '',
  category: 'Pendidikan',
  division: 'Yayasan',
  status: 'upcoming',
  date: new Date().toISOString().slice(0, 10),
  time: '08:00 - 12:00 WIB',
  location: '',
  excerpt: '',
  content: [],
  agenda: [],
  tag: 'Terbuka untuk Umum',
  badgeColor: 'bg-primary',
  featured: false,
  image: '',
}

const asLines = (value) =>
  Array.isArray(value)
    ? value.map((line) => String(line ?? ''))
    : String(value || '')
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean)

const BADGE_OPTIONS = [
  ['bg-primary', 'Hijau utama'],
  ['bg-amber-500', 'Kuning'],
  ['bg-red-500', 'Merah'],
  ['bg-blue-600', 'Biru'],
  ['bg-emerald-600', 'Hijau'],
  ['bg-slate-600', 'Abu-abu'],
]

export default function Activities() {
  const { items, setItems } = useRows('activities', ACTIVITIES, mapActivity, {
    column: 'date',
    ascending: false,
  })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Semua')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [confirmId, setConfirmId] = useState(null)
  const [pendingPhoto, setPendingPhoto] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const toast = useToast()

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchSearch =
          item.title.toLowerCase().includes(search.toLowerCase()) ||
          item.division.toLowerCase().includes(search.toLowerCase())
        const matchStatus =
          status === 'Semua' ||
          (status === 'Mendatang' && item.status === 'upcoming') ||
          (status === 'Selesai' && item.status === 'done')
        return matchSearch && matchStatus
      }),
    [items, search, status],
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

  const handlePhotoSelected = async (url) => {
    setForm((current) => ({ ...current, image: url }))
    if (editing === 'new' || editing === null) {
      setPendingPhoto(url)
      return
    }
    try {
      const row = await updateRow('activities', editing, toActivityRow({ ...form, image: url }))
      setItems((list) => list.map((item) => (item.id === editing ? mapActivity(row) : item)))
      toast('Foto tersimpan ke database.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const save = async () => {
    if (saving) return
    if (!form.title.trim()) {
      setSaveError('Nama Kegiatan wajib diisi.')
      return
    }
    const payload = {
      ...form,
      content: asLines(form.content),
      agenda: (form.agenda || []).filter((item) => item?.time?.trim() || item?.text?.trim()),
    }
    setSaving(true)
    setSaveError('')
    try {
      if (editing === 'new') {
        const row = await insertRow('activities', toActivityRow({ ...payload, slug: slugify(payload.title) }))
        setItems((list) => [mapActivity(row), ...list])
        toast('Agenda baru tersimpan ke database.')
      } else {
        const row = await updateRow('activities', editing, toActivityRow(payload))
        setItems((list) => list.map((item) => (item.id === editing ? mapActivity(row) : item)))
        toast('Perubahan agenda tersimpan ke database.')
      }
      setEditing(null)
      setPendingPhoto(null)
    } catch (error) {
      setSaveError(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    try {
      await deleteRow('activities', confirmId)
      setItems((list) => list.filter((item) => item.id !== confirmId))
      setConfirmId(null)
      toast('Agenda dihapus.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Kegiatan & Agenda"
        description="Kelola agenda yayasan dan unit pendidikan. Agenda mendatang tampil di beranda website."
        action={
          <Button onClick={openCreate}>
            <Plus size={16} /> Tambah Agenda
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
              placeholder="Cari agenda atau unit..."
              className="pl-9"
            />
          </div>
          <div className="w-40 shrink-0">
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option>Semua</option>
              <option>Mendatang</option>
              <option>Selesai</option>
            </Select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<CalendarDays size={40} />}
            title="Belum ada agenda"
            description="Tambahkan agenda baru untuk ditampilkan di halaman kegiatan."
          />
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col rounded-xl border border-border p-4 transition hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="rounded-lg bg-bg-soft px-2.5 py-1 text-center">
                    <p className="text-[10px] font-semibold uppercase text-muted">
                      {new Date(item.date).toLocaleDateString('id-ID', { month: 'short' })}
                    </p>
                    <p className="text-lg font-bold leading-none text-dark">
                      {new Date(item.date).getDate()}
                    </p>
                  </div>
                  <Badge tone={item.status === 'upcoming' ? 'green' : 'gray'}>
                    {item.status === 'upcoming' ? 'Mendatang' : 'Selesai'}
                  </Badge>
                </div>

                <p className="mt-3 text-sm font-semibold leading-snug text-dark">{item.title}</p>
                <p className="mt-1 text-[11px] text-muted">
                  {item.category} · {item.division}
                </p>

                <div className="mt-3 space-y-1 text-[11px] text-muted">
                  <p className="flex items-center gap-1.5">
                    <CalendarDays size={12} /> {dateLabel(item.date)} · {item.time}
                  </p>
                  <p className="flex items-start gap-1.5">
                    <MapPin size={12} className="mt-0.5 shrink-0" /> {item.location}
                  </p>
                </div>

                <div className="mt-4 flex gap-1 border-t border-border pt-3">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(item)} className="flex-1">
                    <Pencil size={13} /> Ubah
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setConfirmId(item.id)}>
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={editing !== null}
        onClose={closeModal}
        title={editing === 'new' ? 'Tambah Agenda Baru' : 'Ubah Agenda'}
        wide
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              Batal
            </Button>
            <Button onClick={save} loading={saving} loadingText="Menyimpan...">
              Simpan Agenda
            </Button>
          </>
        }
      >
        {saveError ? (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700">
            Gagal menyimpan: {saveError}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama Kegiatan" className="sm:col-span-2">
            <Input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Nama kegiatan"
            />
          </Field>
          <Field label="Kategori">
            <Select
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
            >
              {CATEGORIES_ACTIVITY.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </Field>
          <Field label="Unit / Divisi">
            <Select
              value={form.division}
              onChange={(event) => setForm({ ...form, division: event.target.value })}
            >
              {DIVISIONS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </Field>
          <Field label="Tanggal">
            <Input
              type="date"
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
            />
          </Field>
          <Field label="Waktu">
            <Input
              value={form.time}
              onChange={(event) => setForm({ ...form, time: event.target.value })}
            />
          </Field>
          <Field label="Lokasi" className="sm:col-span-2">
            <Input
              value={form.location}
              onChange={(event) => setForm({ ...form, location: event.target.value })}
            />
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
            >
              <option value="upcoming">Mendatang</option>
              <option value="done">Selesai</option>
            </Select>
          </Field>
          <Field label="Deskripsi Singkat" className="sm:col-span-2">
            <Textarea
              value={form.excerpt}
              onChange={(event) => setForm({ ...form, excerpt: event.target.value })}
              rows={3}
            />
          </Field>
          <Field label="Isi Kegiatan" hint="Satu paragraf per baris. Teks ini tampil di halaman detail kegiatan website." className="sm:col-span-2">
            <Textarea
              value={Array.isArray(form.content) ? form.content.join('\n\n') : form.content || ''}
              onChange={(event) => setForm({ ...form, content: event.target.value })}
              rows={5}
              placeholder="Tulis isi kegiatan, satu paragraf per baris..."
            />
          </Field>
          <Field label="Rangkaian Acara" hint="Satu acara per baris, format: jam | nama acara. Contoh: 08:30 | Registrasi & pembukaan. Kosongkan bila tidak ada." className="sm:col-span-2">
            <Textarea
              value={(form.agenda || []).map((item) => `${item.time || ''} | ${item.text || ''}`).join('\n')}
              onChange={(event) =>
                setForm({
                  ...form,
                  agenda: event.target.value.split('\n').map((line) => {
                    const [time = '', ...rest] = line.split('|')
                    return { time: time.trim(), text: rest.join('|').trim() }
                  }),
                })
              }
              rows={4}
              placeholder="08:30 | Registrasi & pembukaan"
            />
          </Field>
          <Field label="Label Kegiatan">
            <Input
              value={form.tag || ''}
              onChange={(event) => setForm({ ...form, tag: event.target.value })}
              placeholder="Terbuka untuk Umum"
            />
          </Field>
          <Field label="Warna Label Kategori">
            <Select
              value={form.badgeColor || 'bg-primary'}
              onChange={(event) => setForm({ ...form, badgeColor: event.target.value })}
            >
              {BADGE_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tampil sebagai Unggulan">
            <Select
              value={form.featured ? 'yes' : 'no'}
              onChange={(event) => setForm({ ...form, featured: event.target.value === 'yes' })}
            >
              <option value="no">Tidak</option>
              <option value="yes">Ya, unggulan</option>
            </Select>
          </Field>
          <Field label="Foto Kegiatan" hint="Pilih foto yang sudah diunggah di halaman Galeri Foto. Kosongkan bila agenda tidak punya foto." className="sm:col-span-2">
            {pendingPhoto ? (
              <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">
                Foto dari Galeri sudah dipilih, tapi belum tersimpan ke database. Klik Simpan untuk menyimpan agenda baru beserta fotonya.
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
        title="Hapus agenda?"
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
        <p className="text-sm text-muted">Agenda ini akan hilang dari halaman kegiatan.</p>
      </Modal>
    </div>
  )
}
