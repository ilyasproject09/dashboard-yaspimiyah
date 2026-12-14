import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, GraduationCap, Save, Users } from 'lucide-react'
import { Badge, Button, Card, Input, PageHeader, Toggle } from '../components/ui.jsx'
import { UNITS } from '../data/mock.js'
import { useRows } from '../lib/useRows.js'
import { errorMessage, updateRow } from '../lib/db.js'
import { mapUnit, toUnitRow } from '../lib/mappers.js'
import { useToast } from '../components/ui.jsx'

export default function Units() {
  const { items: units, setItems } = useRows('units', UNITS, mapUnit, {
    column: 'sort_order',
    ascending: true,
  })
  const toast = useToast()
  const [drafts, setDrafts] = useState({})
  const [savingId, setSavingId] = useState(null)
  const totalStudents = units.reduce((total, unit) => total + (Number(unit.students) || 0), 0)

  // Simpan jumlah siswa manual satu unit ke kolom students di database.
  // Dashboard mengirim seluruh baris unit agar data lain tidak hilang.
  const saveStudents = async (unit) => {
    const students = Math.max(0, Math.trunc(Number(drafts[unit.id] ?? unit.students) || 0))
    if (students === Number(unit.students)) {
      toast('Jumlah siswa belum berubah.')
      return
    }
    const previous = unit.students
    setSavingId(unit.id)
    setItems((list) => list.map((item) => (item.id === unit.id ? { ...item, students } : item)))
    try {
      const row = await updateRow('units', unit.id, toUnitRow({ ...unit, students }))
      setItems((list) => list.map((item) => (item.id === unit.id ? mapUnit(row) : item)))
      setDrafts((current) => ({ ...current, [unit.id]: mapUnit(row).students }))
      toast(`Jumlah siswa ${unit.shortName || unit.name} disimpan: ${students}. Tampil di website.`)
    } catch (error) {
      setItems((list) => list.map((item) => (item.id === unit.id ? { ...item, students: previous } : item)))
      toast(errorMessage(error))
    } finally {
      setSavingId(null)
    }
  }

  const togglePublished = async (unit) => {
    const published = !unit.published
    setItems((list) => list.map((item) => (item.id === unit.id ? { ...item, published } : item)))
    try {
      await updateRow('units', unit.id, toUnitRow({ ...unit, published }))
      toast(published ? 'Unit ditampilkan di website.' : 'Unit disembunyikan dari website.')
    } catch (error) {
      setItems((list) => list.map((item) => (item.id === unit.id ? { ...item, published: unit.published } : item)))
      toast(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Unit Pendidikan"
        description={`Kelola profil ${units.length} unit pendidikan. Setiap unit punya halaman sendiri di website.`}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-muted">Total unit</p>
          <p className="mt-1 text-2xl font-bold text-dark">{units.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Total peserta didik</p>
          <p className="mt-1 text-2xl font-bold text-dark">{totalStudents}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Unit tampil di website</p>
          <p className="mt-1 text-2xl font-bold text-dark">
            {units.filter((unit) => unit.published).length}
          </p>
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {units.map((unit) => (
          <Card key={unit.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <GraduationCap size={20} />
              </div>
              <Badge tone={unit.published ? 'green' : 'gray'}>
                {unit.published ? 'Tampil' : 'Disembunyikan'}
              </Badge>
            </div>

            <h2 className="mt-3 text-sm font-bold leading-snug text-dark">{unit.name}</h2>
            <p className="mt-0.5 text-[11px] text-muted">{unit.level}</p>
            <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">
              {unit.description}
            </p>

            <div className="mt-3 flex items-center gap-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <Users size={12} /> {unit.programCount} program
              </span>
              <span className="text-muted">Pengaturan jumlah siswa ada di bawah</span>
            </div>

            <div className="mt-3 rounded-xl bg-bg-soft px-3 py-2.5">
              <label htmlFor={`students-${unit.id}`} className="block text-[11px] font-semibold text-dark">
                Jumlah siswa (input manual admin)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <Input
                  id={`students-${unit.id}`}
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  className="w-24 text-center font-bold"
                  value={drafts[unit.id] ?? unit.students ?? 0}
                  disabled={savingId === unit.id}
                  onChange={(event) => setDrafts((current) => ({ ...current, [unit.id]: event.target.value }))}
                  onKeyDown={(event) => { if (event.key === 'Enter') saveStudents(unit) }}
                />
                <span className="text-[11px] text-muted">siswa / santri</span>
                <Button size="sm" onClick={() => saveStudents(unit)} loading={savingId === unit.id} loadingText="Menyimpan...">
                  <Save size={13} /> Simpan siswa
                </Button>
              </div>
              <p className="mt-1 text-[11px] text-muted">
                Tersimpan saat tombol ditekan. Angka ini tampil di kartu unit dan halaman detail unit website.
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
              <Link
                to={`/unit/${unit.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
              >
                Kelola unit <ArrowRight size={13} />
              </Link>
              <Toggle
                checked={unit.published}
                onChange={() => togglePublished(unit)}
                label=""
              />
            </div>
          </Card>
        ))}
      </div>

      <p className="mt-5 rounded-xl border border-dashed border-border bg-white px-4 py-3 text-xs text-muted">
        Tombol tampil/sembunyikan langsung menyimpan status publikasi ke Supabase. Jumlah siswa disimpan per unit ke database lalu tampil di website.
      </p>
    </div>
  )
}
