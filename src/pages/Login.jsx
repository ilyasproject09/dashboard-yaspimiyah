import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { Button, Field, Input } from '../components/ui.jsx'
import { ACTIVITIES, NEWS, SITE, UNITS } from '../data/mock.js'
import { isSupabaseConfigured, signIn, supabase } from '../lib/supabase.js'

const FALLBACK_COUNTS = {
  units: UNITS.filter((u) => u.published).length,
  news: NEWS.filter((n) => n.status === 'published').length,
  agenda: ACTIVITIES.length,
}
const CURRENT_YEAR = new Date().getFullYear()

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [counts, setCounts] = useState(() => (supabase ? null : FALLBACK_COUNTS))

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    ;(async () => {
      const [u, n, a] = await Promise.all([
        supabase.from('units').select('id', { count: 'exact', head: true }).eq('published', true),
        supabase.from('news').select('id', { count: 'exact', head: true }).eq('status', 'published'),
        supabase.from('activities').select('id', { count: 'exact', head: true }),
      ])
      if (cancelled) return
      setCounts({
        units: u.count ?? 0,
        news: n.count ?? 0,
        agenda: a.count ?? 0,
      })
    })()
    return () => { cancelled = true }
  }, [])

  const submit = async (event) => {
    event.preventDefault()
    if (!email || !password) {
      setError('Email dan kata sandi wajib diisi.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await signIn(email, password)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa email dan kata sandi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-dark p-12 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
        <div className="absolute -left-16 bottom-10 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1">
            <img
              src={SITE.logo}
              alt={`Logo ${SITE.shortName}`}
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-bold text-white">{SITE.shortName}</p>
            <p className="text-[11px] text-slate-400">Panel Dashboard Yayasan</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-bold leading-snug text-white">
            Kelola seluruh konten website yayasan dari satu tempat.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Ubah berita, agenda, galeri, profil unit, dan informasi kontak. Semua
            perubahan langsung tersimpan ke database dan tampil di website.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3 text-center">
            {[
              [counts ? String(counts.units) : '—', 'Unit Terbit'],
              [counts ? String(counts.news) : '—', 'Berita Terbit'],
              [counts ? String(counts.agenda) : '—', 'Agenda'],
            ].map(([value, label]) => (
              <div key={label} className="rounded-xl bg-white/5 p-3">
                <p className="text-lg font-bold text-white">{value}</p>
                <p className="text-[10px] text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[11px] text-slate-500">
          &copy; {CURRENT_YEAR} {SITE.name}
        </p>
      </div>

      <div className="flex items-center justify-center bg-bg-soft px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
              <img
                src={SITE.logo}
                alt={`Logo ${SITE.shortName}`}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-bold text-dark">{SITE.shortName}</p>
              <p className="text-[11px] text-muted">Panel Dashboard Yayasan</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-dark">Masuk ke Dashboard</h2>
          <p className="mt-1 text-sm text-muted">
            Gunakan akun admin yayasan untuk melanjutkan.
          </p>

          <form className="mt-7 space-y-4" onSubmit={submit}>
            <Field label="Email">
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="pl-10"
                  placeholder="admin@yaspimiyah.sch.id"
                />
              </div>
            </Field>

            <Field label="Kata Sandi">
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <Input
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pl-10 pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShow((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-dark"
                  aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-muted">
                <input type="checkbox" defaultChecked className="accent-primary" />
                Ingat saya
              </label>
              <button type="button" className="font-semibold text-primary">
                Lupa kata sandi?
              </button>
            </div>

            <Button type="submit" className="w-full py-2.5" loading={loading} loadingText="Memeriksa...​">
              Masuk
            </Button>
          </form>

          <p className="mt-6 rounded-xl border border-border bg-white px-3 py-2.5 text-[11px] text-muted">
            {isSupabaseConfigured
              ? 'Login memakai Supabase Auth. Buat akun admin di Supabase Dashboard > Authentication > Users.'
              : 'Supabase belum diatur. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env dashboard.'}
          </p>
        </div>
      </div>
    </div>
  )
}
