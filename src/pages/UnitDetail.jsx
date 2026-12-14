import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  PageHeader,
  Toggle,
  Textarea,
  useToast,
} from '../components/ui.jsx'
import { UNITS } from '../data/mock.js'
import ImageField from '../components/ImageField.jsx'
import { useRows } from '../lib/useRows.js'
import { errorMessage, updateRow } from '../lib/db.js'
import { mapUnit, toUnitRow } from '../lib/mappers.js'

const toLines = (value) => {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim()) return value.split(/\n+/).map((line) => line.trim()).filter(Boolean)
  return []
}

const emptySpeech = { title: '', lead: '', paragraphs: [] }

const emptyCurriculum = { title: '', subtitle: '', text: '', file: '', downloadLabel: 'Download PDF' }

const emptyExtra = { title: '', text: '', items: [], extracurricular: [], assessments: [] }

const emptyEmis = { label: '', stats: [], note: '', file: '' }

export default function UnitDetail() {
  const { slug } = useParams()
  const { items: units, setItems } = useRows('units', UNITS, mapUnit, {
    column: 'sort_order',
    ascending: true,
  })
  const unit = units.find((item) => item.slug === slug) || units[0]
  const [form, setForm] = useState(unit)
  const [published, setPublished] = useState(Boolean(unit?.published))
  const [speechBackup, setSpeechBackup] = useState(null)
  const [curriculumBackup, setCurriculumBackup] = useState(null)
  const [extraBackup, setExtraBackup] = useState(null)
  const [emisBackup, setEmisBackup] = useState(null)
  const toast = useToast()

  useEffect(() => {
    if (!unit) return
    setForm(unit)
    setPublished(Boolean(unit.published))
    setSpeechBackup(null)
    setCurriculumBackup(null)
    setExtraBackup(null)
    setEmisBackup(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit?.id, unit?.slug])

  const leaderInfo = form?.leaderInfo || form?.data?.leader || {}
  const speech = form?.speech && typeof form.speech === 'object' ? form.speech : emptySpeech
  const speechEnabled = Boolean(form?.speech)
  const speechText = toLines(speech.paragraphs).join('\n\n')
  const programs = Array.isArray(form?.programs) ? form.programs : []
  const profile = form?.profile && typeof form.profile === 'object' ? form.profile : { title: '', subtitle: '', items: [] }
  const profileItems = Array.isArray(profile.items) ? profile.items : []
  const curriculum = form?.curriculum && typeof form.curriculum === 'object' ? form.curriculum : null
  const extra = form?.extra && typeof form.extra === 'object' ? form.extra : null
  const extraItems = Array.isArray(extra?.items) ? extra.items : []
  const extracurricular = Array.isArray(extra?.extracurricular) ? extra.extracurricular : []
  const assessments = Array.isArray(extra?.assessments) ? extra.assessments : []
  const emis = form?.emis && typeof form.emis === 'object' ? form.emis : null
  const emisStats = Array.isArray(emis?.stats) ? emis.stats : []
  const features = Array.isArray(form?.features) ? form.features : []

  const save = async (nextForm = form, nextPublished = published, showToast = true) => {
    if (!unit || !nextForm) return
    try {
      const row = await updateRow('units', unit.id, toUnitRow({ ...nextForm, published: nextPublished }))
      const mapped = mapUnit(row)
      setItems((list) => list.map((item) => (item.id === unit.id ? mapped : item)))
      setForm(mapped)
      if (showToast) toast('Data unit pendidikan disimpan.')
    } catch (error) {
      toast(errorMessage(error))
    }
  }

  const updateLeader = (patch) => {
    setForm((current) => {
      const nextInfo = { ...(current.leaderInfo || current.data?.leader || {}), ...patch }
      return {
        ...current,
        leader: patch.name ?? current.leader,
        leaderInfo: nextInfo,
        data: { ...(current.data || {}), leader: nextInfo },
      }
    })
  }

  // Foto dipilih dari Galeri lalu langsung tersimpan ke database.
  const handleImageSelected = async (kind, url) => {
    let nextForm = form
    if (kind === 'logo') nextForm = { ...form, logo: url }
    if (kind === 'hero') nextForm = { ...form, heroImage: url }
    if (kind === 'leader') {
      const nextInfo = { ...leaderInfo, photo: url }
      nextForm = {
        ...form,
        leaderInfo: nextInfo,
        data: { ...(form.data || {}), leader: nextInfo },
      }
    }
    setForm(nextForm)
    if (unit?.id) {
      await save(nextForm, published, false)
      toast('Foto tersimpan ke database.')
    }
  }

  const updateSpeech = (patch) => {
    setForm((current) => ({
      ...current,
      speech: { ...(current.speech || emptySpeech), ...patch },
    }))
  }

  const toggleSpeech = (enabled) => {
    if (!enabled) {
      setSpeechBackup(form.speech || emptySpeech)
      setForm((current) => ({ ...current, speech: null }))
    } else {
      setForm((current) => ({ ...current, speech: speechBackup || emptySpeech }))
    }
  }

  const updateFeature = (index, value) => {
    setForm((current) => {
      const list = [...(Array.isArray(current.features) ? current.features : [])]
      list[index] = value
      return { ...current, features: list }
    })
  }

  const addFeature = () => {
    setForm((current) => ({
      ...current,
      features: [...(Array.isArray(current.features) ? current.features : []), ''],
    }))
  }

  const removeFeature = (index) => {
    setForm((current) => ({
      ...current,
      features: (Array.isArray(current.features) ? current.features : []).filter((_, i) => i !== index),
    }))
  }

  const updateStat = (index, patch) => {
    setForm((current) => {
      const list = [...(Array.isArray(current.stats) ? current.stats : [])]
      list[index] = { ...(list[index] || {}), ...patch }
      return { ...current, stats: list }
    })
  }

  const addStat = () => {
    setForm((current) => ({
      ...current,
      stats: [...(Array.isArray(current.stats) ? current.stats : []), { label: '', value: '' }],
    }))
  }

  const removeStat = (index) => {
    setForm((current) => ({
      ...current,
      stats: (Array.isArray(current.stats) ? current.stats : []).filter((_, i) => i !== index),
    }))
  }

  const updateProgram = (index, patch) => {
    setForm((current) => {
      const list = [...(Array.isArray(current.programs) ? current.programs : [])]
      list[index] = { ...(list[index] || {}), ...patch }
      return { ...current, programs: list, programCount: list.length }
    })
  }

  const addProgram = () => {
    setForm((current) => {
      const list = [...(Array.isArray(current.programs) ? current.programs : []), { title: '', text: '' }]
      return { ...current, programs: list, programCount: list.length }
    })
  }

  const removeProgram = (index) => {
    setForm((current) => {
      const list = (Array.isArray(current.programs) ? current.programs : []).filter((_, i) => i !== index)
      return { ...current, programs: list, programCount: list.length }
    })
  }

  const updateProfileItem = (index, patch) => {
    setForm((current) => {
      const currentProfile = current.profile || { title: '', subtitle: '', items: [] }
      const items = [...(Array.isArray(currentProfile.items) ? currentProfile.items : [])]
      items[index] = { ...(items[index] || {}), ...patch }
      return { ...current, profile: { ...currentProfile, items } }
    })
  }

  const addProfileItem = () => {
    setForm((current) => {
      const currentProfile = current.profile || { title: '', subtitle: '', items: [] }
      const items = [...(Array.isArray(currentProfile.items) ? currentProfile.items : []), { label: '', value: '' }]
      return { ...current, profile: { ...currentProfile, items } }
    })
  }

  const removeProfileItem = (index) => {
    setForm((current) => {
      const currentProfile = current.profile || { title: '', subtitle: '', items: [] }
      const items = (Array.isArray(currentProfile.items) ? currentProfile.items : []).filter((_, i) => i !== index)
      return { ...current, profile: { ...currentProfile, items } }
    })
  }

  const updateCurriculum = (patch) => {
    setForm((current) => ({
      ...current,
      curriculum: { ...(current.curriculum || emptyCurriculum), ...patch },
    }))
  }

  const toggleCurriculum = (enabled) => {
    if (!enabled) {
      setCurriculumBackup(form.curriculum || emptyCurriculum)
      setForm((current) => ({ ...current, curriculum: null }))
    } else {
      setForm((current) => ({ ...current, curriculum: curriculumBackup || emptyCurriculum }))
    }
  }

  const updateExtra = (patch) => {
    setForm((current) => ({
      ...current,
      extra: { ...(current.extra || emptyExtra), ...patch },
    }))
  }

  const toggleExtra = (enabled) => {
    if (!enabled) {
      setExtraBackup(form.extra || emptyExtra)
      setForm((current) => ({ ...current, extra: null }))
    } else {
      setForm((current) => ({ ...current, extra: extraBackup || emptyExtra }))
    }
  }

  const updateEmis = (patch) => {
    setForm((current) => ({
      ...current,
      emis: { ...(current.emis || emptyEmis), ...patch },
    }))
  }

  const toggleEmis = (enabled) => {
    if (!enabled) {
      setEmisBackup(form.emis || emptyEmis)
      setForm((current) => ({ ...current, emis: null }))
    } else {
      setForm((current) => ({ ...current, emis: emisBackup || emptyEmis }))
    }
  }

  const updateEmisStat = (index, patch) => {
    setForm((current) => {
      const currentEmis = current.emis || emptyEmis
      const stats = [...(Array.isArray(currentEmis.stats) ? currentEmis.stats : [])]
      stats[index] = { ...(stats[index] || {}), ...patch }
      return { ...current, emis: { ...currentEmis, stats } }
    })
  }

  const addEmisStat = () => {
    setForm((current) => {
      const currentEmis = current.emis || emptyEmis
      const stats = [...(Array.isArray(currentEmis.stats) ? currentEmis.stats : []), { label: '', value: '' }]
      return { ...current, emis: { ...currentEmis, stats } }
    })
  }

  const removeEmisStat = (index) => {
    setForm((current) => {
      const currentEmis = current.emis || emptyEmis
      const stats = (Array.isArray(currentEmis.stats) ? currentEmis.stats : []).filter((_, i) => i !== index)
      return { ...current, emis: { ...currentEmis, stats } }
    })
  }

  const updateExtraItem = (index, patch) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const items = [...(Array.isArray(currentExtra.items) ? currentExtra.items : [])]
      items[index] = { ...(items[index] || {}), ...patch }
      return { ...current, extra: { ...currentExtra, items } }
    })
  }

  const addExtraItem = () => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const items = [
        ...(Array.isArray(currentExtra.items) ? currentExtra.items : []),
        { id: Date.now(), title: '', text: '', tags: [] },
      ]
      return { ...current, extra: { ...currentExtra, items } }
    })
  }

  const removeExtraItem = (index) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const items = (Array.isArray(currentExtra.items) ? currentExtra.items : []).filter((_, i) => i !== index)
      return { ...current, extra: { ...currentExtra, items } }
    })
  }

  const updateExtraTag = (itemIndex, tagIndex, value) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const items = [...(Array.isArray(currentExtra.items) ? currentExtra.items : [])]
      const tags = [...(Array.isArray(items[itemIndex]?.tags) ? items[itemIndex].tags : [])]
      tags[tagIndex] = value
      items[itemIndex] = { ...(items[itemIndex] || {}), tags }
      return { ...current, extra: { ...currentExtra, items } }
    })
  }

  const addExtraTag = (itemIndex) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const items = [...(Array.isArray(currentExtra.items) ? currentExtra.items : [])]
      const tags = [...(Array.isArray(items[itemIndex]?.tags) ? items[itemIndex].tags : []), '']
      items[itemIndex] = { ...(items[itemIndex] || {}), tags }
      return { ...current, extra: { ...currentExtra, items } }
    })
  }

  const removeExtraTag = (itemIndex, tagIndex) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const items = [...(Array.isArray(currentExtra.items) ? currentExtra.items : [])]
      const tags = (Array.isArray(items[itemIndex]?.tags) ? items[itemIndex].tags : []).filter((_, i) => i !== tagIndex)
      items[itemIndex] = { ...(items[itemIndex] || {}), tags }
      return { ...current, extra: { ...currentExtra, items } }
    })
  }

  const updateExtracurricular = (index, value) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const list = [...(Array.isArray(currentExtra.extracurricular) ? currentExtra.extracurricular : [])]
      list[index] = value
      return { ...current, extra: { ...currentExtra, extracurricular: list } }
    })
  }

  const addExtracurricular = () => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const list = [...(Array.isArray(currentExtra.extracurricular) ? currentExtra.extracurricular : []), '']
      return { ...current, extra: { ...currentExtra, extracurricular: list } }
    })
  }

  const removeExtracurricular = (index) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const list = (Array.isArray(currentExtra.extracurricular) ? currentExtra.extracurricular : []).filter((_, i) => i !== index)
      return { ...current, extra: { ...currentExtra, extracurricular: list } }
    })
  }

  const updateAssessment = (index, value) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const list = [...(Array.isArray(currentExtra.assessments) ? currentExtra.assessments : [])]
      list[index] = value
      return { ...current, extra: { ...currentExtra, assessments: list } }
    })
  }

  const addAssessment = () => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const list = [...(Array.isArray(currentExtra.assessments) ? currentExtra.assessments : []), '']
      return { ...current, extra: { ...currentExtra, assessments: list } }
    })
  }

  const removeAssessment = (index) => {
    setForm((current) => {
      const currentExtra = current.extra || emptyExtra
      const list = (Array.isArray(currentExtra.assessments) ? currentExtra.assessments : []).filter((_, i) => i !== index)
      return { ...current, extra: { ...currentExtra, assessments: list } }
    })
  }

  if (!unit || !form) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6 text-sm text-muted">
        Data unit belum ada. Jalankan database/seed.sql untuk mengisi data awal.
      </div>
    )
  }

  return (
    <div>
      <Link
        to="/unit"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-dark"
      >
        <ArrowLeft size={14} /> Kembali ke semua unit
      </Link>

      <PageHeader
        title={unit.name}
        description={unit.level}
        action={
          <>
            <Badge tone={published ? 'green' : 'gray'}>
              {published ? 'Tampil di website' : 'Disembunyikan'}
            </Badge>
            <Button onClick={() => save()}>
              <Save size={16} /> Simpan
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Identitas Unit" description="Data dasar yang tampil di navbar dan halaman unit" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Nama Lengkap" className="sm:col-span-2">
                <Input
                  value={form.name || ''}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </Field>
              <Field label="Nama Pendek">
                <Input
                  value={form.shortName || ''}
                  onChange={(event) => setForm({ ...form, shortName: event.target.value })}
                />
              </Field>
              <Field label="Jenjang">
                <Input
                  value={form.level || ''}
                  onChange={(event) => setForm({ ...form, level: event.target.value })}
                />
              </Field>
              <Field label="Tagline">
                <Input
                  value={form.tagline || ''}
                  onChange={(event) => setForm({ ...form, tagline: event.target.value })}
                />
              </Field>
              <Field label="Kepala Unit / Pimpinan">
                <Input
                  value={form.leader || ''}
                  onChange={(event) => updateLeader({ name: event.target.value })}
                />
              </Field>
              <Field label="Jabatan Pimpinan" hint="Tampil di bawah foto pimpinan pada halaman unit.">
                <Input
                  value={leaderInfo.role || ''}
                  onChange={(event) => updateLeader({ role: event.target.value })}
                />
              </Field>
              <Field label="Foto Pimpinan (opsional)" hint="Pilih foto dari Galeri. Tampil di bagian Sambutan Pimpinan dan Profil Unit.">
                <ImageField
                  value={leaderInfo.photo || ''}
                  onChange={(value) => updateLeader({ photo: value })}
                  onSelected={(url) => handleImageSelected('leader', url)}
                />
              </Field>
              <Field label="Slug URL" hint={`/unit/${unit.slug}`} className="sm:col-span-2">
                <Input defaultValue={unit.slug} readOnly className="bg-bg-soft" />
              </Field>
              <Field label="Deskripsi" className="sm:col-span-2">
                <Textarea
                  value={form.description || ''}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  rows={4}
                />
              </Field>
              <div className="space-y-3 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-dark">Poin Fitur Hero ({features.length})</p>
                  <Button variant="secondary" size="sm" onClick={addFeature}>
                    <Plus size={14} /> Tambah Poin
                  </Button>
                </div>
                {features.map((value, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={value || ''}
                      onChange={(event) => updateFeature(index, event.target.value)}
                      placeholder="Contoh: Tahsin & Tahfidz Al-Qur'an: membiasakan membaca dan menghafal Al-Qur'an."
                    />
                    <button
                      type="button"
                      onClick={() => removeFeature(index)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      aria-label="Hapus poin fitur"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {!features.length && (
                  <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
                    Belum ada poin fitur. Klik Tambah Poin untuk menambah poin pertama di hero website.
                  </p>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Sambutan Pimpinan"
              description="Teks sambutan pimpinan unit di halaman website"
              action={
                <Toggle
                  checked={speechEnabled}
                  onChange={toggleSpeech}
                  label={speechEnabled ? 'Tampil' : 'Sembunyi'}
                />
              }
            />
            {speechEnabled ? (
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Field label="Judul Sambutan" className="sm:col-span-2">
                  <Input
                    value={speech.title || ''}
                    onChange={(event) => updateSpeech({ title: event.target.value })}
                    placeholder="Contoh: Membangun Generasi Berilmu, Berakhlak, dan Bertakwa"
                  />
                </Field>
                <Field label="Kata Pembuka (Lead)" className="sm:col-span-2">
                  <Textarea
                    rows={2}
                    value={speech.lead || ''}
                    onChange={(event) => updateSpeech({ lead: event.target.value })}
                  />
                </Field>
                <Field label="Isi Sambutan" hint="Pisahkan tiap paragraf dengan baris kosong." className="sm:col-span-2">
                  <Textarea
                    rows={6}
                    value={speechText}
                    onChange={(event) => updateSpeech({ paragraphs: toLines(event.target.value) })}
                  />
                </Field>
                <p className="text-[11px] text-muted sm:col-span-2">
                  Nama, jabatan, dan foto pimpinan di atas dipakai pada bagian sambutan ini di website.
                </p>
              </div>
            ) : (
              <p className="p-5 text-sm text-muted">
                Sambutan pimpinan disembunyikan dari halaman website unit ini.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Program Unggulan"
              description={`${programs.length} program`}
              action={
                <Button variant="secondary" size="sm" onClick={addProgram}>
                  <Plus size={14} /> Tambah Program
                </Button>
              }
            />
            <div className="space-y-4 p-5">
              <Field label="Label Program" hint="Tampil sebagai label di hero halaman unit.">
                <Input
                  value={form.programLabel || ''}
                  onChange={(event) => setForm({ ...form, programLabel: event.target.value })}
                />
              </Field>
              <Field label="Judul Bagian Program">
                <Input
                  value={form.programsTitle || ''}
                  onChange={(event) => setForm({ ...form, programsTitle: event.target.value })}
                />
              </Field>
              <Field label="Teks Pengantar Program">
                <Textarea
                  rows={3}
                  value={form.programsText || ''}
                  onChange={(event) => setForm({ ...form, programsText: event.target.value })}
                />
              </Field>
              <div className="space-y-3">
                {programs.map((program, index) => (
                  <div key={index} className="rounded-xl border border-border p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-semibold text-dark">Program {index + 1}</p>
                      <button
                        type="button"
                        onClick={() => removeProgram(index)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        aria-label="Hapus program"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Judul Program">
                        <Input
                          value={program.title || ''}
                          onChange={(event) => updateProgram(index, { title: event.target.value })}
                        />
                      </Field>
                      <Field label="Isi Program">
                        <Textarea
                          rows={2}
                          value={program.text || ''}
                          onChange={(event) => updateProgram(index, { text: event.target.value })}
                        />
                      </Field>
                    </div>
                  </div>
                ))}
                {!programs.length && (
                  <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
                    Belum ada program. Klik Tambah Program untuk membuat program pertama.
                  </p>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Profil Unit"
              description="Judul, pengantar, dan data identitas lembaga di halaman unit"
              action={
                <Button variant="secondary" size="sm" onClick={addProfileItem}>
                  <Plus size={14} /> Tambah Baris
                </Button>
              }
            />
            <div className="space-y-4 p-5">
              <Field label="Judul Profil Unit">
                <Input
                  value={profile.title || ''}
                  onChange={(event) => setForm({ ...form, profile: { ...profile, title: event.target.value } })}
                />
              </Field>
              <Field label="Pengantar Profil Unit">
                <Textarea
                  rows={3}
                  value={profile.subtitle || ''}
                  onChange={(event) => setForm({ ...form, profile: { ...profile, subtitle: event.target.value } })}
                />
              </Field>
              <div className="space-y-3">
                {profileItems.map((item, index) => (
                  <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
                    <Field label={index === 0 ? 'Label' : undefined}>
                      <Input
                        value={item.label || ''}
                        onChange={(event) => updateProfileItem(index, { label: event.target.value })}
                        placeholder="Contoh: NPSN"
                      />
                    </Field>
                    <Field label={index === 0 ? 'Isi' : undefined}>
                      <Input
                        value={item.value || ''}
                        onChange={(event) => updateProfileItem(index, { value: event.target.value })}
                        placeholder="Contoh: 510032050052"
                      />
                    </Field>
                    <button
                      type="button"
                      onClick={() => removeProfileItem(index)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      aria-label="Hapus baris profil"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {!profileItems.length && (
                  <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
                    Belum ada baris profil. Klik Tambah Baris untuk menambah data lembaga.
                  </p>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Kurikulum"
              description="Kartu kurikulum di halaman unit, misalnya KTSP TK Kober"
              action={
                <Toggle
                  checked={Boolean(curriculum)}
                  onChange={toggleCurriculum}
                  label={curriculum ? 'Tampil' : 'Sembunyi'}
                />
              }
            />
            {curriculum ? (
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Field label="Label Kecil Kurikulum" hint="Contoh: KTSP">
                  <Input
                    value={curriculum.subtitle || ''}
                    onChange={(event) => updateCurriculum({ subtitle: event.target.value })}
                  />
                </Field>
                <Field label="Judul Kurikulum">
                  <Input
                    value={curriculum.title || ''}
                    onChange={(event) => updateCurriculum({ title: event.target.value })}
                    placeholder="Contoh: Kurikulum Tingkat Satuan Pendidikan"
                  />
                </Field>
                <Field label="Isi Kurikulum" className="sm:col-span-2">
                  <Textarea
                    rows={4}
                    value={curriculum.text || ''}
                    onChange={(event) => updateCurriculum({ text: event.target.value })}
                  />
                </Field>
                <Field label="Link / File Kurikulum" hint="Tulis alamat file. Contoh file lama: /Assets/tk-kober/ktsp.png">
                  <Input
                    value={curriculum.file || ''}
                    onChange={(event) => updateCurriculum({ file: event.target.value })}
                  />
                </Field>
                <Field label="Label Tombol Unduh">
                  <Input
                    value={curriculum.downloadLabel || ''}
                    onChange={(event) => updateCurriculum({ downloadLabel: event.target.value })}
                  />
                </Field>
              </div>
            ) : (
              <p className="p-5 text-sm text-muted">
                Kartu kurikulum disembunyikan dari halaman website unit ini.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Muatan Lokal & Program Pembelajaran"
              description="Bagian khusus TK Kober: muatan lokal, pengembangan diri, dan penilaian"
              action={
                <Toggle
                  checked={Boolean(extra)}
                  onChange={toggleExtra}
                  label={extra ? 'Tampil' : 'Sembunyi'}
                />
              }
            />
            {extra ? (
              <div className="space-y-5 p-5">
                <Field label="Judul Bagian">
                  <Input
                    value={extra.title || ''}
                    onChange={(event) => updateExtra({ title: event.target.value })}
                    placeholder="Contoh: Muatan Lokal"
                  />
                </Field>
                <Field label="Teks Pengantar Bagian">
                  <Textarea
                    rows={3}
                    value={extra.text || ''}
                    onChange={(event) => updateExtra({ text: event.target.value })}
                  />
                </Field>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-dark">Kartu Muatan Lokal ({extraItems.length})</p>
                    <Button variant="secondary" size="sm" onClick={addExtraItem}>
                      <Plus size={14} /> Tambah Kartu
                    </Button>
                  </div>
                  {extraItems.map((item, itemIndex) => (
                    <div key={itemIndex} className="rounded-xl border border-border p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-xs font-semibold text-dark">Kartu {itemIndex + 1}</p>
                        <button
                          type="button"
                          onClick={() => removeExtraItem(itemIndex)}
                          className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                          aria-label="Hapus kartu muatan lokal"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Judul Kartu">
                          <Input
                            value={item.title || ''}
                            onChange={(event) => updateExtraItem(itemIndex, { title: event.target.value })}
                          />
                        </Field>
                        <Field label="Isi Kartu">
                          <Textarea
                            rows={3}
                            value={item.text || ''}
                            onChange={(event) => updateExtraItem(itemIndex, { text: event.target.value })}
                          />
                        </Field>
                      </div>
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-semibold text-muted">Label kecil pada kartu</p>
                          <Button variant="secondary" size="sm" onClick={() => addExtraTag(itemIndex)}>
                            <Plus size={12} /> Tambah Label
                          </Button>
                        </div>
                        {(Array.isArray(item.tags) ? item.tags : []).map((tag, tagIndex) => (
                          <div key={tagIndex} className="flex items-center gap-2">
                            <Input
                              value={tag}
                              onChange={(event) => updateExtraTag(itemIndex, tagIndex, event.target.value)}
                              placeholder="Contoh: Bahasa Sunda"
                            />
                            <button
                              type="button"
                              onClick={() => removeExtraTag(itemIndex, tagIndex)}
                              className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                              aria-label="Hapus label"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {!extraItems.length && (
                    <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
                      Belum ada kartu. Klik Tambah Kartu untuk menambah kartu muatan lokal pertama.
                    </p>
                  )}
                </div>
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-dark">Pengembangan Diri / Ekstrakurikuler ({extracurricular.length})</p>
                      <Button variant="secondary" size="sm" onClick={addExtracurricular}>
                        <Plus size={14} /> Tambah
                      </Button>
                    </div>
                    {extracurricular.map((value, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Input
                          value={value}
                          onChange={(event) => updateExtracurricular(index, event.target.value)}
                          placeholder="Contoh: Melukis"
                        />
                        <button
                          type="button"
                          onClick={() => removeExtracurricular(index)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          aria-label="Hapus pengembangan diri"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    {!extracurricular.length && (
                      <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
                        Belum ada pengembangan diri.
                      </p>
                    )}
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-dark">Sistem Penilaian ({assessments.length})</p>
                      <Button variant="secondary" size="sm" onClick={addAssessment}>
                        <Plus size={14} /> Tambah
                      </Button>
                    </div>
                    {assessments.map((value, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Input
                          value={value}
                          onChange={(event) => updateAssessment(index, event.target.value)}
                          placeholder="Contoh: Observasi kegiatan harian"
                        />
                        <button
                          type="button"
                          onClick={() => removeAssessment(index)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          aria-label="Hapus penilaian"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    {!assessments.length && (
                      <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
                        Belum ada sistem penilaian.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="p-5 text-sm text-muted">
                Bagian muatan lokal dan program pembelajaran disembunyikan dari halaman website unit ini.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Data EMIS Unit"
              description="Kartu EMIS di halaman unit, misalnya EMIS MDT Miftahul Hidayah"
              action={
                <Toggle
                  checked={Boolean(emis)}
                  onChange={toggleEmis}
                  label={emis ? 'Tampil' : 'Sembunyi'}
                />
              }
            />
            {emis ? (
              <div className="space-y-4 p-5">
                <Field label="Label Kecil EMIS">
                  <Input
                    value={emis.label || ''}
                    onChange={(event) => updateEmis({ label: event.target.value })}
                    placeholder="Contoh: EMIS 2025/2026"
                  />
                </Field>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-dark">Angka EMIS ({emisStats.length})</p>
                    <Button variant="secondary" size="sm" onClick={addEmisStat}>
                      <Plus size={14} /> Tambah Angka
                    </Button>
                  </div>
                  {emisStats.map((stat, index) => (
                    <div key={index} className="grid gap-2 sm:grid-cols-[5rem_1fr_auto] sm:items-end">
                      <Field label={index === 0 ? 'Angka' : undefined}>
                        <Input
                          value={stat.value || ''}
                          className="text-center font-semibold"
                          onChange={(event) => updateEmisStat(index, { value: event.target.value })}
                        />
                      </Field>
                      <Field label={index === 0 ? 'Label' : undefined}>
                        <Input
                          value={stat.label || ''}
                          onChange={(event) => updateEmisStat(index, { label: event.target.value })}
                          placeholder="Contoh: Total Santri"
                        />
                      </Field>
                      <button
                        type="button"
                        onClick={() => removeEmisStat(index)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                        aria-label="Hapus angka EMIS"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  {!emisStats.length && (
                    <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
                      Belum ada angka EMIS. Klik Tambah Angka untuk menambah data pertama.
                    </p>
                  )}
                </div>
                <Field label="Catatan EMIS">
                  <Textarea
                    rows={3}
                    value={emis.note || ''}
                    onChange={(event) => updateEmis({ note: event.target.value })}
                  />
                </Field>
                <Field label="Link / File Dokumen EMIS" hint="Tulis alamat file. Contoh file lama: /Assets/dokumen/BAP_2025_2026_Genap_510032050052.pdf">
                  <Input
                    value={emis.file || ''}
                    onChange={(event) => updateEmis({ file: event.target.value })}
                  />
                </Field>
              </div>
            ) : (
              <p className="p-5 text-sm text-muted">
                Kartu data EMIS disembunyikan dari halaman website unit ini.
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Publikasi" />
            <div className="space-y-4 p-5">
              <Toggle
                checked={published}
                onChange={setPublished}
                label="Tampilkan unit di website"
              />
              <p className="text-[11px] text-muted">
                Jika dimatikan, halaman unit tidak muncul di menu navigasi website.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Statistik Unit"
              description="Angka di foto hero halaman unit"
              action={
                <Button variant="secondary" size="sm" onClick={addStat}>
                  <Plus size={14} /> Tambah Angka
                </Button>
              }
            />
            <div className="space-y-3 p-5">
              <Field
                label="Jumlah Siswa (input manual admin)"
                hint="Angka ini tersimpan ke database (kolom students) saat klik Simpan, lalu tampil di kartu unit, halaman Beranda, Profil, dan detail unit di website. Bila diubah, angka Siswa/Santri/Peserta Didik pada statistik ikut berubah otomatis."
              >
                <Input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.students ?? 0}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      students: Math.max(0, Math.trunc(Number(event.target.value) || 0)),
                    }))
                  }
                />
              </Field>
              {(form.stats || []).map((stat, index) => (
                <div key={index} className="grid grid-cols-[5rem_1fr_auto] items-end gap-2">
                  <Input
                    value={stat.value || ''}
                    className="text-center font-semibold"
                    onChange={(event) => updateStat(index, { value: event.target.value })}
                  />
                  <Input
                    value={stat.label || ''}
                    onChange={(event) => updateStat(index, { label: event.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => removeStat(index)}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                    aria-label="Hapus statistik"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {!(form.stats || []).length && (
                <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
                  Belum ada angka statistik. Klik Tambah Angka untuk menambah angka pertama.
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Foto & Logo" />
            <div className="space-y-4 p-5">
              <Field label="Logo Unit">
                <ImageField
                  value={form.logo || ''}
                  onChange={(value) => setForm((current) => ({ ...current, logo: value }))}
                  onSelected={(url) => handleImageSelected('logo', url)}
                />
              </Field>
              <Field label="Foto Hero">
                <ImageField
                  value={form.heroImage || ''}
                  onChange={(value) => setForm((current) => ({ ...current, heroImage: value }))}
                  onSelected={(url) => handleImageSelected('hero', url)}
                />
              </Field>
              <p className="text-[11px] text-muted">
                Foto dipilih dari halaman Galeri Foto, lalu langsung tersimpan ke database. Perubahan teks lain tetap perlu klik Simpan.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
