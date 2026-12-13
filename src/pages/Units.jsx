import { Link } from 'react-router-dom'
import { ArrowRight, GraduationCap, Users } from 'lucide-react'
import { Badge, Card, PageHeader, Toggle } from '../components/ui.jsx'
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
  const totalStudents = units.reduce((total, unit) => total + unit.students, 0)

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
                <Users size={12} /> {unit.students} peserta
              </span>
              <span>{unit.programCount} program</span>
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
        Tombol tampil/sembunyikan langsung menyimpan status publikasi ke Supabase.
      </p>
    </div>
  )
}
