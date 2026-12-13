import { useEffect, useState } from 'react'
import { ExternalLink, Plus, Save } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
  Toggle,
  useToast,
} from '../components/ui.jsx'
import { CTA, HERO, NAV_MENU, SITE } from '../data/mock.js'
import ImageField from '../components/ImageField.jsx'
import { errorMessage, fetchSettings, updateSettings } from '../lib/db.js'
import { heroToJson, mapSettings } from '../lib/mappers.js'

export default function Settings() {
  const [site, setSite] = useState(SITE)
  const [hero, setHero] = useState(HERO)
  const [cta, setCta] = useState(CTA)
  const [heroRaw, setHeroRaw] = useState(null)
  const toast = useToast()

  useEffect(() => {
    let active = true
    fetchSettings()
      .then((row) => {
        if (!active || !row) return
        const settings = mapSettings(row)
        setSite({ ...SITE, ...settings.site })
        setHeroRaw(settings.hero)
        setHero({
          ...HERO,
          ...settings.hero,
          primaryCta: settings.hero.primaryCta?.label || settings.hero.primaryCta || HERO.primaryCta,
          secondaryCta:
            settings.hero.secondaryCta?.label || settings.hero.secondaryCta || HERO.secondaryCta,
        })
        setCta({ ...CTA, ...settings.cta })
      })
      .catch((error) => toast(errorMessage(error)))
    return () => {
      active = false
    }
  }, [toast])

  const save = async (patchOverride) => {
    try {
      await updateSettings(patchOverride || {
        short_name: site.shortName,
        name: site.name,
        tagline: site.tagline,
        founded_year: Number(site.foundedYear) || 2000,
        logo: site.logo,
        description: site.description,
        meta_description: site.metaDescription,
        hero: heroToJson({
          ...(heroRaw || {}),
          ...hero,
          primaryCta:
            typeof hero.primaryCta === 'string'
              ? { label: hero.primaryCta, to: heroRaw?.primaryCta?.to || '/profil' }
              : hero.primaryCta,
          secondaryCta:
            typeof hero.secondaryCta === 'string'
              ? { label: hero.secondaryCta, to: heroRaw?.secondaryCta?.to || '/kegiatan' }
              : hero.secondaryCta,
        }),
        cta,
      })
      toast(patchOverride ? 'Foto tersimpan ke database.' : 'Pengaturan situs disimpan.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  // Logo dipilih dari Galeri lalu langsung tersimpan ke database.
  const handleLogoSelected = async (url) => {
    setSite((current) => ({ ...current, logo: url }))
    await save({ logo: url })
  }

  // Gambar hero dipilih dari Galeri lalu langsung tersimpan ke database.
  const handleHeroSelected = async (url) => {
    setHero((current) => ({ ...current, image: url }))
    const nextHero = {
      ...(heroRaw || {}),
      ...hero,
      image: url,
      primaryCta:
        typeof hero.primaryCta === 'string'
          ? { label: hero.primaryCta, to: heroRaw?.primaryCta?.to || '/profil' }
          : hero.primaryCta,
      secondaryCta:
        typeof hero.secondaryCta === 'string'
          ? { label: hero.secondaryCta, to: heroRaw?.secondaryCta?.to || '/kegiatan' }
          : hero.secondaryCta,
    }
    await save({ hero: heroToJson(nextHero) })
  }

  return (
    <div>
      <PageHeader
        title="Pengaturan Situs"
        description="Identitas yayasan, hero beranda, dan banner pendaftaran di website."
        action={
          <Button onClick={() => save()}>
            <Save size={16} /> Simpan
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Identitas Yayasan" description="Dipakai di navbar, footer, dan judul halaman" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Nama Pendek">
                <Input
                  value={site.shortName}
                  onChange={(event) => setSite({ ...site, shortName: event.target.value })}
                />
              </Field>
              <Field label="Tagline">
                <Input
                  value={site.tagline}
                  onChange={(event) => setSite({ ...site, tagline: event.target.value })}
                />
              </Field>
              <Field label="Nama Lengkap" className="sm:col-span-2">
                <Input
                  value={site.name}
                  onChange={(event) => setSite({ ...site, name: event.target.value })}
                />
              </Field>
              <Field label="Tahun Berdiri" hint='Label "Sejak 2000" mengikuti nilai ini.'>
                <Input
                  type="number"
                  value={site.foundedYear}
                  onChange={(event) => setSite({ ...site, foundedYear: event.target.value })}
                />
              </Field>
              <Field label="Logo" hint="Pilih foto dari halaman Galeri Foto.">
                <ImageField
                  value={site.logo}
                  onChange={(value) => setSite({ ...site, logo: value })}
                  onSelected={handleLogoSelected}
                />
              </Field>
              <Field label="Deskripsi Yayasan" className="sm:col-span-2">
                <Textarea
                  rows={3}
                  value={site.description}
                  onChange={(event) => setSite({ ...site, description: event.target.value })}
                />
              </Field>
              <Field label="Meta Description" hint="Untuk mesin pencari" className="sm:col-span-2">
                <Input
                  value={site.metaDescription}
                  onChange={(event) => setSite({ ...site, metaDescription: event.target.value })}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Hero Beranda" description="Bagian pertama halaman depan" />
            <div className="space-y-4 p-5">
              <Field label="Badge Atas">
                <Input
                  value={hero.badge}
                  onChange={(event) => setHero({ ...hero, badge: event.target.value })}
                />
              </Field>
              <Field label="Judul Utama">
                <Textarea
                  rows={2}
                  value={hero.titleLines}
                  onChange={(event) => setHero({ ...hero, titleLines: event.target.value })}
                />
              </Field>
              <Field label="Subjudul">
                <Textarea
                  rows={3}
                  value={hero.subtitle}
                  onChange={(event) => setHero({ ...hero, subtitle: event.target.value })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Tombol Utama">
                  <Input
                    value={hero.primaryCta}
                    onChange={(event) => setHero({ ...hero, primaryCta: event.target.value })}
                  />
                </Field>
                <Field label="Tombol Kedua">
                  <Input
                    value={hero.secondaryCta}
                    onChange={(event) => setHero({ ...hero, secondaryCta: event.target.value })}
                  />
                </Field>
              </div>
              <Field label="Gambar Hero" hint="Pilih foto dari halaman Galeri Foto.">
                <ImageField
                  value={hero.image}
                  onChange={(value) => setHero({ ...hero, image: value })}
                  onSelected={handleHeroSelected}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Banner Pendaftaran" description="Bagian ajakan di beranda" />
            <div className="space-y-4 p-5">
              <Toggle
                checked={cta.active}
                onChange={(value) => setCta({ ...cta, active: value })}
                label="Tampilkan banner pendaftaran"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Badge">
                  <Input
                    value={cta.badge}
                    onChange={(event) => setCta({ ...cta, badge: event.target.value })}
                  />
                </Field>
                <Field label="Tahun Ajaran">
                  <Input
                    value={cta.year}
                    onChange={(event) => setCta({ ...cta, year: event.target.value })}
                  />
                </Field>
              </div>
              <Field label="Judul">
                <Input
                  value={cta.title}
                  onChange={(event) => setCta({ ...cta, title: event.target.value })}
                />
              </Field>
              <Field label="Teks">
                <Textarea
                  rows={3}
                  value={cta.text}
                  onChange={(event) => setCta({ ...cta, text: event.target.value })}
                />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Pratinjau Identitas" />
            <div className="p-5">
              <div className="rounded-xl border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                    YP
                  </div>
                  <div>
                    <p className="text-sm font-bold text-dark">{site.shortName}</p>
                    <p className="text-[10px] text-muted">{site.tagline}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">{site.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="green">Sejak {site.foundedYear}</Badge>
                  <Badge tone="gray">5 Unit</Badge>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Menu Navigasi"
              action={
                <Button variant="secondary" size="sm" onClick={() => toast('Menu baru ditambahkan.')}>
                  <Plus size={14} /> Menu
                </Button>
              }
            />
            <ul className="divide-y divide-border">
              {NAV_MENU.map((menu, index) => (
                <li key={menu} className="flex items-center justify-between px-5 py-2.5">
                  <span className="text-xs text-dark">
                    {index + 1}. {menu}
                  </span>
                  <Badge tone="gray">Halaman</Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Status Publikasi" />
            <div className="space-y-3 p-5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted">Website publik</span>
                <Badge tone="green">Aktif</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Domain</span>
                <span className="font-semibold text-dark">yaspimiyah.sch.id</span>
              </div>
              <a
                href="http://localhost:5173"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border py-2 font-semibold text-dark hover:bg-bg-soft"
              >
                <ExternalLink size={14} /> Buka website
              </a>
            </div>
          </Card>

          <Card>
            <CardHeader title="Bahasa" />
            <div className="p-5">
              <Select defaultValue="id">
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </Select>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
