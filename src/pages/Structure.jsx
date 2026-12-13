import { useMemo, useState } from 'react'
import { Pencil, Plus, Search, Trash2, UserRound } from 'lucide-react'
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
import ImageField from '../components/ImageField.jsx'
import { PEOPLE } from '../data/mock.js'
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage, insertRow, updateRow } from '../lib/db.js'
import { mapPerson } from '../lib/mappers.js'

const emptyForm = { name: '', role: '', level: 'Unit', unit: 'Yayasan' }

// Satu orang hanya satu data. Nama dibandingkan setelah dibersihkan:
// huruf kapital, spasi, dan tanda baca diabaikan.
const cleanName = (name) =>
  String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

export default function Structure() {
  const { items, setItems } = useRows('people', PEOPLE, mapPerson, {
    column: 'sort_order',
    ascending: true,
  })
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('Semua')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [confirmId, setConfirmId] = useState(null)
  // Foto yang baru diunggah untuk data baru: belum masuk database
  // sampai tombol Simpan diklik. File-nya sudah ada di Storage.
  const [pendingPhoto, setPendingPhoto] = useState(null)
  const toast = useToast()

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchSearch =
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.role.toLowerCase().includes(search.toLowerCase())
        return matchSearch && (level === 'Semua' || item.level === level)
      }),
    [items, search, level],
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

  const findDuplicate = (name) =>
    items.find((item) => item.id !== editing && cleanName(item.name) === cleanName(name))

  // Foto dipilih dari Galeri. Untuk pengurus yang sudah ada, foto langsung
  // ditulis ke database saat dipilih. Pengurus baru menunggu tombol Simpan.
  const handlePhotoSelected = async (url) => {
    if (editing !== 'new' && editing !== null && findDuplicate(form.name)) {
      toast('Nama ini sudah ada. Satu orang hanya satu data.')
      return
    }
    setForm((current) => ({ ...current, photo: url }))
    if (editing === 'new' || editing === null) {
      setPendingPhoto(url)
      return
    }
    try {
      const row = await updateRow('people', editing, {
        name: form.name,
        role: form.role || '',
        level: form.level || 'Unit',
        unit: form.unit || 'Yayasan',
        description: form.description || '',
        photo: url,
        sort_order: 0,
      })
      setItems((list) => list.map((item) => (item.id === editing ? mapPerson(row) : item)))
      toast('Foto tersimpan ke database.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const save = async () => {
    if (!form.name.trim()) return
    if (findDuplicate(form.name)) {
      toast('Nama ini sudah ada. Satu orang hanya satu data: kepala sekolah cukup satu data, otomatis tampil sebagai guru.')
      return
    }
    const payload = {
      name: form.name,
      role: form.role || '',
      level: form.level || 'Unit',
      unit: form.unit || 'Yayasan',
      description: form.description || '',
      photo: form.photo || '',
      sort_order: 0,
    }
    try {
      if (editing === 'new') {
        const row = await insertRow('people', payload)
        setItems((list) => [...list, mapPerson(row)])
        toast('Pengurus ditambahkan.')
      } else {
        const row = await updateRow('people', editing, payload)
        setItems((list) => list.map((item) => (item.id === editing ? mapPerson(row) : item)))
        toast('Data pengurus disimpan.')
      }
      setEditing(null)
    } catch (error) {
      toast(errorMessage(error))
    }
    setPendingPhoto(null)
  }

  const remove = async () => {
    try {
      await deleteRow('people', confirmId)
      // File di Storage tidak dihapus: foto ini milik Galeri dan bisa masih
      // dipakai halaman lain. Hapus file hanya lewat halaman Galeri Foto.
      setItems((list) => list.filter((item) => item.id !== confirmId))
      setConfirmId(null)
      toast('Pengurus dihapus.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const counts = {
    Pimpinan: items.filter((item) => item.level === 'Pimpinan').length,
    'Kepala Sekolah': items.filter((item) => item.level === 'Unit').length,
    // Total guru. Kepala sekolah juga guru, jadi level Unit ikut dihitung.
    Guru: items.filter((item) => item.level === 'Unit' || item.level === 'Guru').length,
  }

  return (
    <div>
      <PageHeader
        title="Struktur & Pengurus"
        description="Data pimpinan yayasan, kepala unit, dan tenaga pendidik. Tampil di halaman /struktur."
        action={
          <Button onClick={openCreate}>
            <Plus size={16} /> Tambah Pengurus
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {Object.entries(counts).map(([key, value]) => (
          <Card key={key} className="flex items-center gap-3 p-4">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <UserRound size={18} />
            </div>
            <div>
              <p className="text-lg font-bold text-dark">{value}</p>
              <p className="text-[11px] text-muted">{key}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap gap-3 border-b border-border p-4">
          <div className="relative min-w-56 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau jabatan..."
              className="pl-9"
            />
          </div>
          <div className="w-40 shrink-0">
            <Select value={level} onChange={(event) => setLevel(event.target.value)}>
              <option>Semua</option>
              <option>Pimpinan</option>
              <option value="Unit">Kepala Sekolah</option>
              <option>Guru</option>
            </Select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<UserRound size={40} />}
            title="Data tidak ditemukan"
            description="Ubah filter atau tambahkan pengurus baru."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-bg-soft text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Nama</th>
                  <th className="px-4 py-3 font-semibold">Jabatan</th>
                  <th className="px-4 py-3 font-semibold">Tingkat</th>
                  <th className="px-4 py-3 font-semibold">Unit</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-bg-soft/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                      {item.photo ? (
                        <img
                          src={item.photo}
                          alt={item.name}
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-soft text-xs font-bold text-primary">
                          {item.name
                            .split(' ')
                            .slice(0, 2)
                            .map((word) => word[0])
                            .join('')}
                        </span>
                      )}
                        <span className="font-semibold text-dark">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted">{item.role}</td>
                    <td className="px-4 py-3.5">
                      <Badge tone={item.level === 'Pimpinan' ? 'green' : 'blue'}>
                        {item.level === 'Unit' ? 'Kepala Sekolah' : item.level}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted">{item.unit}</td>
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
        title={editing === 'new' ? 'Tambah Pengurus' : 'Ubah Data Pengurus'}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Batal
            </Button>
            <Button onClick={save}>Simpan</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama Lengkap dan Gelar" className="sm:col-span-2">
            <Input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </Field>
          <Field label="Jabatan" className="sm:col-span-2">
            <Input
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value })}
            />
          </Field>
          <Field label="Tingkat">
            <Select
              value={form.level}
              onChange={(event) => setForm({ ...form, level: event.target.value })}
            >
              <option>Pimpinan</option>
              <option value="Unit">Kepala Sekolah</option>
              <option>Guru</option>
            </Select>
          </Field>
          <Field label="Unit">
            <Select
              value={form.unit}
              onChange={(event) => setForm({ ...form, unit: event.target.value })}
            >
              {['Yayasan', 'Pondok Pesantren', 'TK Kober', 'MDT', 'SMP IT', 'SMA IT'].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </Field>
          <Field label="Foto Pengurus" hint="Pilih foto yang sudah diunggah di halaman Galeri Foto." className="sm:col-span-2">
            {pendingPhoto && (
              <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">
                Foto dari Galeri sudah dipilih, tapi belum tersimpan ke database. Klik Simpan untuk menyimpan pengurus baru beserta fotonya.
              </p>
            )}
            <ImageField
              value={form.photo || ''}
              onChange={(value) => setForm((current) => ({ ...current, photo: value }))}
              onSelected={handlePhotoSelected}
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        title="Hapus pengurus?"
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
        <p className="text-sm text-muted">Data akan hilang dari halaman struktur website.</p>
      </Modal>
    </div>
  )
}
