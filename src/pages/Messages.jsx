import { useMemo, useState } from 'react'
import { Mail, MailOpen, Search, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  useToast,
} from '../components/ui.jsx'
import { MESSAGES } from '../data/mock.js'
import { useRows } from '../lib/useRows.js'
import { deleteRow, errorMessage, updateRow } from '../lib/db.js'
import { mapMessage } from '../lib/mappers.js'

export default function Messages() {
  const { items, setItems } = useRows('messages', MESSAGES, mapMessage, {
    column: 'created_at',
    ascending: false,
  })
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('Semua')
  const [active, setActive] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const toast = useToast()

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const q = search.toLowerCase()
        const matchSearch =
          item.name.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q) ||
          item.message.toLowerCase().includes(q)
        const matchFilter =
          filter === 'Semua' ||
          (filter === 'Belum Dibaca' && !item.read) ||
          (filter === 'Sudah Dibaca' && item.read)
        return matchSearch && matchFilter
      }),
    [items, search, filter],
  )

  const openMessage = async (item) => {
    setActive({ ...item, read: true })
    setItems((list) =>
      list.map((message) => (message.id === item.id ? { ...message, read: true } : message)),
    )
    if (item.read) return
    try {
      await updateRow('messages', item.id, { read: true })
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const remove = async () => {
    try {
      await deleteRow('messages', confirmId)
      setItems((list) => list.filter((item) => item.id !== confirmId))
      setConfirmId(null)
      setActive(null)
      toast('Pesan dihapus.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Pesan Masuk"
        description="Pesan dari formulir kontak website. Pesan baru ditandai pada menu."
        action={
          <Badge tone="yellow">
            {items.filter((item) => !item.read).length} belum dibaca
          </Badge>
        }
      />

      <Card>
        <div className="flex flex-wrap gap-3 border-b border-border p-4">
          <div className="relative min-w-56 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari pengirim, email, atau isi pesan..."
              className="pl-9"
            />
          </div>
          <div className="w-44 shrink-0">
            <Select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option>Semua</option>
              <option>Belum Dibaca</option>
              <option>Sudah Dibaca</option>
            </Select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Mail size={40} />}
            title="Tidak ada pesan"
            description="Pesan dari pengunjung website akan muncul di sini."
          />
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openMessage(item)}
                className="flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-bg-soft/60"
              >
                <div
                  className={`mt-0.5 rounded-xl p-2 ${
                    item.read ? 'bg-bg-soft text-muted' : 'bg-primary/10 text-primary'
                  }`}
                >
                  {item.read ? <MailOpen size={16} /> : <Mail size={16} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={`text-sm ${
                        item.read ? 'font-medium text-dark' : 'font-bold text-dark'
                      }`}
                    >
                      {item.name}
                    </p>
                    <Badge tone={item.read ? 'gray' : 'green'}>
                      {item.read ? 'Dibaca' : 'Baru'}
                    </Badge>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">{item.message}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {item.date}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={active !== null}
        onClose={() => setActive(null)}
        title={active ? `${active.name}` : 'Pesan'}
        description={active ? `${active.name} <${active.email}>` : ''}
        footer={
          <>
            <Button variant="danger" onClick={() => setConfirmId(active.id)}>
              <Trash2 size={14} /> Hapus
            </Button>
            <Button variant="secondary" onClick={() => setActive(null)}>
              Tutup
            </Button>
          </>
        }
      >
        {active && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-[11px]">
              <Badge tone="gray">{active.date}</Badge>
            </div>
            <p className="rounded-xl bg-bg-soft p-4 text-sm leading-relaxed text-dark">
              {active.message}
            </p>
            <div className="rounded-xl border border-border p-4 text-xs text-muted flex flex-wrap items-center gap-3">
              <span>Balasan akan dikirim ke <span className="font-semibold text-dark">{active.email}</span>.</span>
              <a href={`mailto:${active.email}`} className="font-semibold text-primary hover:underline">Balas via Email</a>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        title="Hapus pesan?"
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
        <p className="text-sm text-muted">Pesan akan dihapus dari kotak masuk.</p>
      </Modal>
    </div>
  )
}
