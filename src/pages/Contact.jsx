import { useEffect, useState } from 'react'
import { MapPin, MessageCircle, Phone, Plus, Save, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  PageHeader,
  Textarea,
  useToast,
} from '../components/ui.jsx'
import { CONTACT } from '../data/mock.js'
import { errorMessage, fetchSettings, updateSettings } from '../lib/db.js'
import { mapSettings } from '../lib/mappers.js'
import ImageField from '../components/ImageField.jsx'

export default function Contact() {
  const [contact, setContact] = useState(CONTACT)
  const [social, setSocial] = useState(CONTACT.social)
  const [newSocial, setNewSocial] = useState({ label: '', href: '' })
  const toast = useToast()

  useEffect(() => {
    let active = true
    fetchSettings()
      .then((row) => {
        if (!active || !row) return
        const { contact: saved } = mapSettings(row)
        setContact({ ...CONTACT, ...saved })
        if (saved.social) setSocial(saved.social)
      })
      .catch((error) => toast(errorMessage(error)))
    return () => {
      active = false
    }
  }, [toast])

  const save = async () => {
    try {
      await updateSettings({ contact: { ...contact, social } })
      toast('Informasi kontak disimpan.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const addSocial = () => {
    if (!newSocial.label.trim()) return
    setSocial((list) => [
      ...list,
      {
        id: Math.max(0, ...list.map((item) => item.id)) + 1,
        label: newSocial.label,
        href: newSocial.href || '#',
      },
    ])
    setNewSocial({ label: '', href: '' })
    toast('Media sosial ditambahkan.')
  }

  return (
    <div>
      <PageHeader
        title="Kontak & Sosial"
        description="Informasi kontak di footer dan halaman /kontak website."
        action={
          <Button onClick={save}>
            <Save size={16} /> Simpan
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Informasi Kontak" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Alamat Lengkap" className="sm:col-span-2">
                <Textarea
                  rows={3}
                  value={contact.address}
                  onChange={(event) => setContact({ ...contact, address: event.target.value })}
                />
              </Field>
              <Field label="Alamat Singkat (TopBar/Footer)" className="sm:col-span-2">
                <Input
                  value={contact.addressLabel || ''}
                  onChange={(event) => setContact({ ...contact, addressLabel: event.target.value })}
                  placeholder="Kp. Cinisti RT 01/RW 07, Kab. Garut"
                />
              </Field>
              <Field label="Judul Halaman Kontak" className="sm:col-span-2">
                <Input value={contact.heroTitle || ''} onChange={(event) => setContact({ ...contact, heroTitle: event.target.value })} />
              </Field>
              <Field label="Badge Halaman Kontak">
                <Input value={contact.heroBadge || ''} onChange={(event) => setContact({ ...contact, heroBadge: event.target.value })} />
              </Field>
              <Field label="Sambutan Halaman Kontak">
                <Input value={contact.heroSubtitle || ''} onChange={(event) => setContact({ ...contact, heroSubtitle: event.target.value })} />
              </Field>
              <Field label="Foto Hero Halaman Kontak" className="sm:col-span-2">
                <ImageField value={contact.heroImage || ''} onChange={(url) => setContact({ ...contact, heroImage: url })} />
              </Field>
              <Field label="Telepon">
                <Input
                  value={contact.phone}
                  onChange={(event) => setContact({ ...contact, phone: event.target.value })}
                />
              </Field>
              <Field label="WhatsApp" hint="Format angka tanpa tanda +">
                <Input
                  value={contact.whatsapp}
                  onChange={(event) => setContact({ ...contact, whatsapp: event.target.value })}
                />
              </Field>
              <Field label="Email">
                <Input
                  value={contact.email}
                  onChange={(event) => setContact({ ...contact, email: event.target.value })}
                />
              </Field>
              <Field label="Hari Operasional">
                <Input
                  value={contact.hours}
                  onChange={(event) => setContact({ ...contact, hours: event.target.value })}
                />
              </Field>
              <Field label="Jam Operasional">
                <Input
                  value={contact.hoursDetail}
                  onChange={(event) => setContact({ ...contact, hoursDetail: event.target.value })}
                />
              </Field>
              <Field label="Link Google Maps">
                <Input
                  value={contact.mapsUrl}
                  onChange={(event) => setContact({ ...contact, mapsUrl: event.target.value })}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Media Sosial"
              description="Tautan ikon di footer website"
              action={
                <Badge tone="gray">{social.length} akun</Badge>
              }
            />
            <ul className="divide-y divide-border">
              {social.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <MessageCircle size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-dark">{item.label}</p>
                    <p className="truncate text-[11px] text-muted">{item.href}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSocial((list) => list.filter((x) => x.id !== item.id))}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                    aria-label="Hapus sosial"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="grid gap-2 border-t border-border p-4 sm:grid-cols-[1fr_1fr_auto]">
              <Input
                placeholder="Nama platform"
                value={newSocial.label}
                onChange={(event) => setNewSocial({ ...newSocial, label: event.target.value })}
              />
              <Input
                placeholder="https://..."
                value={newSocial.href}
                onChange={(event) => setNewSocial({ ...newSocial, href: event.target.value })}
              />
              <Button onClick={addSocial}>
                <Plus size={15} /> Tambah
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Pratinjau Kontak" />
            <div className="space-y-4 p-5 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-primary" />
                <p className="text-muted">{contact.address}</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone size={16} className="mt-0.5 shrink-0 text-primary" />
                <p className="text-muted">
                  {contact.phone}
                  <br />
                  {contact.hours} · {contact.hoursDetail}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <MessageCircle size={16} className="mt-0.5 shrink-0 text-primary" />
                <p className="text-muted">{contact.email}</p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Formulir Kontak" />
            <div className="space-y-2 p-5 text-xs text-muted">
              <p>Formulir website mengirim pesan ke menu <span className="font-semibold text-dark">Pesan Masuk</span>.</p>
              <div className="rounded-xl border border-border p-3">
                <p className="font-semibold text-dark">Field aktif</p>
                <ul className="mt-1.5 list-inside list-disc space-y-1">
                  <li>Nama dan email pengirim</li>
                  <li>Isi pesan</li>
                </ul>
              </div>
              <p>Bagian bawah halaman Kontak menampilkan daftar unit pendidikan dari menu Unit, lengkap dengan logo dan nama pimpinan unit.</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
