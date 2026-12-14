import { useMemo, useState } from 'react'
import {
  Banknote,
  Eye,
  HeartHandshake,
  Landmark,
  Pencil,
  Plus,
  Search,
  Smartphone,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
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

import {
  CATEGORIES,
  METHOD_OPTIONS,
  STATUS_OPTIONS,
  loadTransactions,
  rupiah,
  saveTransactions,
  donationSummary,
} from '../lib/donations.js'

const EMPTY_FORM = {
  donor: '',
  phone: '',
  amount: '',
  method: 'Bank',
  type: 'masuk',
  status: 'Selesai',
  category: 'Umum',
  note: '',
  date: new Date().toISOString().slice(0, 10),
}

const tanggalLabel = (iso) => {
  if (!iso) return '-'
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return iso
  return new Date(year, month - 1, day).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const methodIcon = (method) => {
  if (method === 'Bank') return <Landmark size={14} />
  if (method === 'E-Wallet') return <Smartphone size={14} />
  return <Banknote size={14} />
}

const statusTone = (status) => (status === 'Selesai' ? 'green' : status === 'Pending' ? 'yellow' : 'red')

export default function Donations() {
  const [items, setItems] = useState(loadTransactions)
  const [search, setSearch] = useState('')
  const [methodFilter, setMethodFilter] = useState('Semua')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [confirmId, setConfirmId] = useState(null)
  const toast = useToast()

  const saveItems = (next) => {
    setItems(next)
    saveTransactions(next)
  }

  // Saldo hanya menghitung transaksi berstatus Selesai.
  const summary = useMemo(() => donationSummary(items), [items])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items
      .filter((item) => {
        const matchSearch =
          !q ||
          item.donor.toLowerCase().includes(q) ||
          item.phone.toLowerCase().includes(q) ||
          item.note.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        const matchMethod = methodFilter === 'Semua' || item.method === methodFilter
        const matchStatus = statusFilter === 'Semua' || item.status === statusFilter
        return matchSearch && matchMethod && matchStatus
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  }, [items, search, methodFilter, statusFilter])

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEdit = (item) => {
    setEditing(item)
    setForm({ ...item, amount: String(item.amount) })
    setFormOpen(true)
  }

  const submit = () => {
    const amount = Number(form.amount)
    if (!form.donor.trim()) {
      toast('Nama donatur wajib diisi.')
      return
    }
    if (!amount || amount <= 0) {
      toast('Nominal donasi harus lebih dari Rp0.')
      return
    }
    const payload = {
      donor: form.donor.trim(),
      phone: form.phone.trim() || '-',
      amount,
      method: form.method,
      type: form.type,
      status: form.status,
      category: form.category,
      note: form.note.trim(),
      date: form.date || new Date().toISOString().slice(0, 10),
    }
    if (editing) {
      saveItems(items.map((item) => (item.id === editing.id ? { ...item, ...payload } : item)))
      toast('Transaksi donasi diperbarui. Saldo ikut berubah bila statusnya Selesai.')
    } else {
      const id = items.length ? Math.max(...items.map((item) => item.id)) + 1 : 1
      saveItems([{ id, ...payload }, ...items])
      toast('Transaksi donasi ditambahkan. Saldo bertambah bila statusnya Selesai.')
    }
    setFormOpen(false)
    setEditing(null)
  }

  const remove = () => {
    saveItems(items.filter((item) => item.id !== confirmId))
    setConfirmId(null)
    toast('Transaksi donasi dihapus.')
  }

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))

  return (
    <div>
      <PageHeader
        title="Transaksi Donasi"
        description="Kelola donasi donatur. Nominal transaksi berstatus Selesai masuk ke saldo saat ini."
        action={
          <Button onClick={openAdd}>
            <Plus size={16} /> Tambah Transaksi
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Saldo Saat Ini</p>
              <span className="rounded-lg bg-primary/10 p-1.5 text-primary"><Wallet size={16} /></span>
            </div>
            <p className="text-xl font-extrabold text-dark">{rupiah(summary.balance)}</p>
            <p className="mt-1 text-xs text-muted">Dari transaksi Selesai saja</p>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Total Masuk</p>
              <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600"><TrendingUp size={16} /></span>
            </div>
            <p className="text-xl font-extrabold text-dark">{rupiah(summary.masuk)}</p>
            <p className="mt-1 text-xs text-muted">Donasi selesai diterima</p>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Total Keluar</p>
              <span className="rounded-lg bg-red-50 p-1.5 text-red-500"><TrendingDown size={16} /></span>
            </div>
            <p className="text-xl font-extrabold text-dark">{rupiah(summary.keluar)}</p>
            <p className="mt-1 text-xs text-muted">Penyaluran dan pengeluaran selesai</p>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Menunggu Konfirmasi</p>
              <span className="rounded-lg bg-amber-50 p-1.5 text-amber-600"><Eye size={16} /></span>
            </div>
            <p className="text-xl font-extrabold text-dark">{summary.pending} transaksi</p>
            <p className="mt-1 text-xs text-muted">Belum masuk ke saldo</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap gap-3 border-b border-border p-4">
          <div className="relative min-w-56 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari donatur, nomor WhatsApp, kategori, atau catatan..."
              className="pl-9"
            />
          </div>
          <div className="w-40 shrink-0">
            <Select value={methodFilter} onChange={(event) => setMethodFilter(event.target.value)}>
              <option>Semua</option>
              {METHOD_OPTIONS.map((option) => <option key={option}>{option}</option>)}
            </Select>
          </div>
          <div className="w-40 shrink-0">
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option>Semua</option>
              {STATUS_OPTIONS.map((option) => <option key={option}>{option}</option>)}
            </Select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<HeartHandshake size={40} />}
            title="Tidak ada transaksi"
            description="Coba ubah kata pencarian atau filter. Transaksi baru bisa ditambah dengan tombol Tambah Transaksi."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-border bg-bg-soft/60 text-left text-xs text-muted">
                  <th className="px-5 py-3 font-semibold">Tanggal</th>
                  <th className="px-5 py-3 font-semibold">Donatur</th>
                  <th className="px-5 py-3 font-semibold">Metode</th>
                  <th className="px-5 py-3 font-semibold">Kategori</th>
                  <th className="px-5 py-3 text-right font-semibold">Nominal</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-bg-soft/50">
                    <td className="whitespace-nowrap px-5 py-4 text-muted">{tanggalLabel(item.date)}</td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-dark">{item.donor}</p>
                      <p className="text-xs text-muted">{item.phone}</p>
                      {item.note && <p className="mt-0.5 max-w-64 truncate text-xs text-muted">{item.note}</p>}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 font-medium text-dark">
                        {methodIcon(item.method)} {item.method}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-muted">{item.category}</td>
                    <td className={`whitespace-nowrap px-5 py-4 text-right font-bold ${item.type === 'masuk' ? 'text-emerald-600' : 'text-red-500'}`}>
                      {item.type === 'masuk' ? '+' : '-'} {rupiah(item.amount)}
                      <span className="block text-[10px] font-medium text-muted">{item.type === 'masuk' ? 'Masuk' : 'Keluar'}</span>
                    </td>
                    <td className="px-5 py-4"><Badge tone={statusTone(item.status)}>{item.status}</Badge></td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(item)} aria-label={`Ubah ${item.donor}`}>
                          <Pencil size={14} />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => setConfirmId(item.id)} aria-label={`Hapus ${item.donor}`}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="border-t border-border px-5 py-3 text-[11px] text-muted">
          UI saja untuk sekarang. Data belum tersimpan ke database. Saldo hanya menghitung transaksi berstatus Selesai.
        </p>
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Ubah Transaksi Donasi' : 'Tambah Transaksi Donasi'}
        description="Isi data donatur dan nominal. Status Selesai langsung masuk ke saldo saat ini."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={submit}>{editing ? 'Simpan Perubahan' : 'Tambah Transaksi'}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama Donatur">
            <Input value={form.donor} onChange={set('donor')} placeholder="Nama donatur" />
          </Field>
          <Field label="Nomor WhatsApp">
            <Input value={form.phone} onChange={set('phone')} placeholder="08xxxxxxxxxx" inputMode="tel" />
          </Field>
          <Field label="Nominal (Rp)">
            <Input value={form.amount} onChange={set('amount')} type="number" min="1" step="1000" placeholder="100000" />
          </Field>
          <Field label="Tanggal">
            <Input value={form.date} onChange={set('date')} type="date" />
          </Field>
          <Field label="Metode">
            <Select value={form.method} onChange={set('method')}>
              {METHOD_OPTIONS.map((option) => <option key={option}>{option}</option>)}
            </Select>
          </Field>
          <Field label="Jenis Transaksi">
            <Select value={form.type} onChange={set('type')}>
              <option value="masuk">Masuk (donasi diterima)</option>
              <option value="keluar">Keluar (penyaluran/pengeluaran)</option>
            </Select>
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={set('status')}>
              {STATUS_OPTIONS.map((option) => <option key={option}>{option}</option>)}
            </Select>
          </Field>
          <Field label="Kategori">
            <Select value={form.category} onChange={set('category')}>
              {CATEGORIES.map((option) => <option key={option}>{option}</option>)}
            </Select>
          </Field>
          <Field label="Catatan" className="sm:col-span-2">
            <Textarea rows={3} value={form.note} onChange={set('note')} placeholder="Catatan transaksi, misalnya untuk pembangunan masjid" />
          </Field>
        </div>
      </Modal>

      <Modal
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        title="Hapus transaksi donasi?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmId(null)}>Batal</Button>
            <Button variant="danger" onClick={remove}>Ya, hapus</Button>
          </>
        }
      >
        <p className="text-sm text-muted">Transaksi akan dihapus dari daftar dan tidak lagi dihitung ke saldo saat ini.</p>
      </Modal>
    </div>
  )
}
