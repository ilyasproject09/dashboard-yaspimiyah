import { useEffect, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Modal,
  PageHeader,
  Textarea,
  useToast,
} from '../components/ui.jsx'
import { PROFILE, STATS_HOME } from '../data/mock.js'
import ImageField from '../components/ImageField.jsx'
import { errorMessage, fetchSettings, updateSettings } from '../lib/db.js'
import { mapSettings } from '../lib/mappers.js'

export default function Profile() {
  const [profile, setProfile] = useState(PROFILE)
  const [stats, setStats] = useState(STATS_HOME)
  const [history, setHistory] = useState([''])
  const [newMission, setNewMission] = useState('')
  const [newValue, setNewValue] = useState('')
  const [modal, setModal] = useState(null)
  const toast = useToast()

  useEffect(() => {
    let active = true
    fetchSettings()
      .then((row) => {
        if (!active || !row) return
        const settings = mapSettings(row)
        if (settings.profile?.eyebrow) {
          setProfile({
            ...settings.profile,
            values: (settings.profile.values || []).map((value) =>
              typeof value === 'string' ? value : value.title,
            ),
          })
        }
        if (settings.stats?.length) setStats(settings.stats)
        if (settings.history?.length) setHistory(settings.history)
      })
      .catch((error) => toast(errorMessage(error)))
    return () => {
      active = false
    }
  }, [toast])

  const save = async (overrides) => {
    const override = overrides && typeof overrides === 'object' ? overrides : {}
    const profileImage = 'image' in override ? override.image : profile.image || ''
    const heroImage = 'heroImage' in override ? override.heroImage : profile.heroImage || ''
    try {
      const row = await fetchSettings()
      const settings = row ? mapSettings(row) : null
      const existingValues = settings?.values || []
      const values = profile.values.map((title) => {
        const found = existingValues.find(
          (value) => (typeof value === 'string' ? value : value.title) === title,
        )
        return typeof found === 'object' && found ? { ...found, title } : { id: 0, title, text: '', icon: 'heart' }
      })
      await updateSettings({
        profile: { ...profile, values: profile.values, image: profileImage, heroImage },
        stats_home: stats,
        vision: profile.vision,
        missions: profile.missions,
        values_list: values,
        history,
        about: {
          ...(settings?.about || {}),
          eyebrow: profile.eyebrow,
          titleLines: profile.title.split('\n'),
          paragraphs: profile.paragraphs,
        },
      })
      toast('Halaman profil, visi, dan misi disimpan.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  // Foto dipilih dari Galeri lalu langsung tersimpan ke database.
  const handleProfileImageSelected = async (url) => {
    setProfile((current) => ({ ...current, image: url }))
    await save({ image: url })
  }

  // Foto hero dipilih dari Galeri lalu langsung tersimpan ke database.
  const handleHeroImageSelected = async (url) => {
    setProfile((current) => ({ ...current, heroImage: url }))
    await save({ heroImage: url })
  }

  const addMission = () => {
    if (!newMission.trim()) return
    setProfile({
      ...profile,
      missions: [...profile.missions, newMission.trim()],
    })
    setNewMission('')
    toast('Poin misi ditambahkan.')
  }

  const addValue = () => {
    if (!newValue.trim()) return
    setProfile({ ...profile, values: [...profile.values, newValue.trim()] })
    setNewValue('')
    toast('Nilai yayasan ditambahkan.')
  }

  return (
    <div>
      <PageHeader
        title="Profil, Visi & Misi"
        description="Konten halaman /profil website. Semua perubahan tampil langsung setelah disimpan."
        action={
          <Button onClick={() => save()}>
            <Save size={16} /> Simpan Perubahan
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Foto Hero" description="Gambar besar di bagian atas halaman profil website" />
            <div className="space-y-4 p-5">
              <Field label="Foto Hero" hint="Pilih foto dari Galeri. Foto langsung tersimpan saat dipilih.">
                <ImageField
                  value={profile.heroImage || profile.image || ''}
                  onChange={(value) =>
                    setProfile((current) => ({ ...current, heroImage: value }))
                  }
                  onSelected={handleHeroImageSelected}
                  noneLabel="Belum ada foto hero"
                />
                <p className="mt-1 text-[11px] text-muted">
                  Foto ini tampil besar di atas halaman profil website. Pilih dulu foto di halaman Galeri Foto bila belum ada.
                </p>
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Tentang Yayasan" description="Bagian sambutan di halaman profil" />
            <div className="space-y-4 p-5">
              <Field label="Label Kecil (eyebrow)">
                <Input
                  value={profile.eyebrow}
                  onChange={(event) => setProfile({ ...profile, eyebrow: event.target.value })}
                />
              </Field>
              <Field label="Judul Utama">
                <Input
                  value={profile.title}
                  onChange={(event) => setProfile({ ...profile, title: event.target.value })}
                />
              </Field>
              <Field label="Paragraf 1">
                <Textarea
                  value={profile.paragraphs[0]}
                  onChange={(event) =>
                    setProfile({
                      ...profile,
                      paragraphs: [event.target.value, profile.paragraphs[1]],
                    })
                  }
                  rows={3}
                />
              </Field>
              <Field label="Paragraf 2">
                <Textarea
                  value={profile.paragraphs[1]}
                  onChange={(event) =>
                    setProfile({
                      ...profile,
                      paragraphs: [profile.paragraphs[0], event.target.value],
                    })
                  }
                  rows={3}
                />
              </Field>
              <Field label="Gambar Profil">
                <ImageField
                  value={profile.image || ''}
                  onChange={(value) => setProfile((current) => ({ ...current, image: value }))}
                  onSelected={handleProfileImageSelected}
                />
                <p className="mt-1 text-[11px] text-muted">
                  Gambar profil dipilih dari halaman Galeri Foto.
                </p>
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Visi" />
            <div className="p-5">
              <Textarea
                value={profile.vision}
                onChange={(event) => setProfile({ ...profile, vision: event.target.value })}
                rows={3}
              />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Misi"
              description={`${profile.missions.length} poin`}
              action={
                <Button variant="secondary" size="sm" onClick={() => setModal('mission')}>
                  <Plus size={14} /> Tambah
                </Button>
              }
            />
            <ul className="divide-y divide-border">
              {profile.missions.map((mission, index) => (
                <li key={`${mission}-${index}`} className="flex items-start gap-3 px-5 py-3.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                    {index + 1}
                  </span>
                  <p className="flex-1 text-sm text-dark">{mission}</p>
                  <button
                    type="button"
                    onClick={() =>
                      setProfile({
                        ...profile,
                        missions: profile.missions.filter((_, i) => i !== index),
                      })
                    }
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                    aria-label="Hapus misi"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Nilai-Nilai Yayasan"
              description={`${profile.values.length} nilai`}
              action={
                <Button variant="secondary" size="sm" onClick={() => setModal('value')}>
                  <Plus size={14} /> Tambah
                </Button>
              }
            />
            <div className="flex flex-wrap gap-2 p-5">
              {profile.values.map((value, index) => (
                <span
                  key={`${value}-${index}`}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-soft px-3 py-1.5 text-xs font-semibold text-dark"
                >
                  {value}
                  <button
                    type="button"
                    onClick={() =>
                      setProfile({
                        ...profile,
                        values: profile.values.filter((_, i) => i !== index),
                      })
                    }
                    className="text-red-500"
                    aria-label="Hapus nilai"
                  >
                    <Trash2 size={12} />
                  </button>
                </span>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Statistik Beranda" description="Angka di bawah hero" />
            <div className="space-y-3 p-5">
              {stats.map((item) => (
                <div key={item.id} className="flex gap-2">
                  <Input
                    value={item.value}
                    onChange={(event) =>
                      setStats((list) =>
                        list.map((stat) =>
                          stat.id === item.id ? { ...stat, value: event.target.value } : stat,
                        ),
                      )
                    }
                    className="w-24 text-center font-bold"
                  />
                  <Input
                    value={item.label}
                    onChange={(event) =>
                      setStats((list) =>
                        list.map((stat) =>
                          stat.id === item.id ? { ...stat, label: event.target.value } : stat,
                        ),
                      )
                    }
                    className="flex-1"
                  />
                </div>
              ))}
              <p className="text-[11px] text-muted">
                "Tahun berdiri" dihitung otomatis dari tahun {2000} yang diatur di Pengaturan
                Situs.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Sejarah Singkat" />
            <div className="p-5">
              <Textarea
                rows={6}
                value={(history || []).join('\n\n')}
                onChange={(event) =>
                  setHistory(event.target.value.split('\n').filter((line) => line.trim()))
                }
              />
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={modal === 'mission'}
        onClose={() => setModal(null)}
        title="Tambah Poin Misi"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Batal
            </Button>
            <Button
              onClick={() => {
                addMission()
                setModal(null)
              }}
            >
              Tambah
            </Button>
          </>
        }
      >
        <Field label="Teks Misi">
          <Textarea
            value={newMission}
            onChange={(event) => setNewMission(event.target.value)}
            rows={3}
            placeholder="Tulis poin misi..."
          />
        </Field>
      </Modal>

      <Modal
        open={modal === 'value'}
        onClose={() => setModal(null)}
        title="Tambah Nilai Yayasan"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Batal
            </Button>
            <Button
              onClick={() => {
                addValue()
                setModal(null)
              }}
            >
              Tambah
            </Button>
          </>
        }
      >
        <Field label="Nama Nilai">
          <Input
            value={newValue}
            onChange={(event) => setNewValue(event.target.value)}
            placeholder="Contoh: Iman & Taqwa"
          />
        </Field>
      </Modal>
    </div>
  )
}
