import { useState } from 'react'
import { Plus, Search, ShieldCheck, Trash2, UserRound } from 'lucide-react'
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
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage } from '../lib/db.js'
import { mapProfileUser } from '../lib/mappers.js'

const initialUsers = [
  {
    id: 1,
    name: 'Admin Yayasan',
    email: 'admin@yaspimiyah.sch.id',
    role: 'Super Admin',
    status: 'active',
    lastLogin: '2026-12-13 08:15',
  },
  {
    id: 2,
    name: 'Sekretariat',
    email: 'sekretariat@yaspimiyah.sch.id',
    role: 'Editor',
    status: 'active',
    lastLogin: '2026-12-12 14:02',
  },
  {
    id: 3,
    name: 'Tim IT',
    email: 'it@yaspimiyah.sch.id',
    role: 'Editor',
    status: 'invited',
    lastLogin: '-',
  },
]

const roles = ['Super Admin', 'Admin', 'Editor', 'Penulis']
const emptyForm = { name: '', email: '', role: 'Editor' }

export default function Users() {
  const { items, setItems } = useRows('profiles', initialUsers, mapProfileUser, {
    column: 'created_at',
    ascending: true,
  })
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [confirmId, setConfirmId] = useState(null)
  const toast = useToast()

  const filtered = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.email.toLowerCase().includes(search.toLowerCase()),
  )

  const save = () => {
    if (!form.name.trim() || !form.email.trim()) return
    setForm(emptyForm)
    setOpen(false)
    toast('Undang pengguna lewat Supabase Dashboard > Authentication > Invite user.')
  }

  const remove = async () => {
    try {
      await deleteRow('profiles', confirmId)
      setItems((list) => list.filter((item) => item.id !== confirmId))
      setConfirmId(null)
      toast('Profil pengguna dihapus.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Pengguna"
        description="Daftar akun dashboard dari Supabase Auth. Undangan dikirim dari Supabase Dashboard."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus size={16} /> Undang Pengguna
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
            <UserRound size={18} />
          </div>
          <div>
            <p className="text-lg font-bold text-dark">{items.length}</p>
            <p className="text-[11px] text-muted">Total pengguna</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
            <ShieldCheck size={18} />
          </div>
          <div>
            <p className="text-lg font-bold text-dark">
              {items.filter((item) => item.status === 'active').length}
            </p>
            <p className="text-[11px] text-muted">Akun aktif</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
            <Plus size={18} />
          </div>
          <div>
            <p className="text-lg font-bold text-dark">
              {items.filter((item) => item.status === 'invited').length}
            </p>
            <p className="text-[11px] text-muted">Menunggu undangan</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="border-b border-border p-4">
          <div className="relative max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau email..."
              className="pl-9"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={<UserRound size={40} />} title="Pengguna tidak ditemukan" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-bg-soft text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Nama</th>
                  <th className="px-4 py-3 font-semibold">Peran</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Login Terakhir</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-bg-soft/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-bg-soft text-xs font-bold text-primary">
                          {item.name
                            .split(' ')
                            .slice(0, 2)
                            .map((word) => word[0])
                            .join('')}
                        </div>
                        <div>
                          <p className="font-semibold text-dark">{item.name}</p>
                          <p className="text-[11px] text-muted">{item.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={item.role === 'Super Admin' ? 'green' : 'blue'}>
                        {item.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={item.status === 'active' ? 'green' : 'yellow'}>
                        {item.status === 'active' ? 'Aktif' : 'Diundang'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted">{item.lastLogin}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmId(item.id)}
                          disabled={item.role === 'Super Admin'}
                        >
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
        open={open}
        onClose={() => setOpen(false)}
        title="Undang Pengguna"
        description="Pengguna menerima email undangan dan membuat kata sandi sendiri."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={save}>Kirim Undangan</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Nama">
            <Input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Nama pengguna"
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="nama@yaspimiyah.sch.id"
            />
          </Field>
          <Field label="Peran">
            <Select
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value })}
            >
              {roles.map((role) => (
                <option key={role}>{role}</option>
              ))}
            </Select>
          </Field>
          <p className="rounded-xl bg-bg-soft p-3 text-[11px] text-muted">
            Model peran: Super Admin mengatur pengguna, Admin mengatur semua konten,
            Editor dan Penulis hanya mengubah konten.
          </p>
        </div>
      </Modal>

      <Modal
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        title="Hapus pengguna?"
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
        <p className="text-sm text-muted">Pengguna tidak bisa masuk ke dashboard lagi.</p>
      </Modal>
    </div>
  )
}
