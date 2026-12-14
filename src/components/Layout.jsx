import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Blocks,
  CalendarDays,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react'
import { SITE, MESSAGES } from '../data/mock.js'
import { useRows } from '../lib/useRows.js'
import { mapMessage } from '../lib/mappers.js'
import { signOut } from '../lib/supabase.js'
import { Spinner } from './LoadingOverlay.jsx'

const sections = [
  {
    label: 'Ringkasan',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Konten Website',
    items: [
      { to: '/berita', label: 'Berita', icon: Newspaper },
      { to: '/kegiatan', label: 'Kegiatan & Agenda', icon: CalendarDays },
      { to: '/galeri', label: 'Galeri Foto', icon: Images },
      { to: '/video', label: 'Video', icon: Video },
      { to: '/fasilitas', label: 'Fasilitas', icon: Blocks },
    ],
  },
  {
    label: 'Halaman',
    items: [
      { to: '/profil', label: 'Profil, Visi & Misi', icon: Sparkles },
      { to: '/struktur', label: 'Struktur & Pengurus', icon: Users },
    ],
  },
  {
    label: 'Lembaga',
    items: [{ to: '/unit', label: 'Unit Pendidikan', icon: GraduationCap }],
  },
  {
    label: 'Komunikasi',
    items: [{ to: '/pesan', label: 'Pesan Masuk', icon: Mail }],
  },
  {
    label: 'Keuangan',
    items: [{ to: '/donasi', label: 'Transaksi Donasi', icon: HeartHandshake }],
  },
  {
    label: 'Pengaturan',
    items: [
      { to: '/pengaturan', label: 'Pengaturan Situs', icon: Settings },
      { to: '/kontak', label: 'Kontak & Sosial', icon: Share2 },
      { to: '/pengguna', label: 'Pengguna', icon: ShieldCheck },
    ],
  },
]

const titleMap = [
  ['/berita', 'Berita'],
  ['/kegiatan', 'Kegiatan & Agenda'],
  ['/galeri', 'Galeri Foto'],
  ['/video', 'Video'],
  ['/fasilitas', 'Fasilitas'],
  ['/profil', 'Profil, Visi & Misi'],
  ['/struktur', 'Struktur & Pengurus'],
  ['/unit', 'Unit Pendidikan'],
  ['/pesan', 'Pesan Masuk'],
  ['/donasi', 'Transaksi Donasi'],
  ['/pengaturan', 'Pengaturan Situs'],
  ['/kontak', 'Kontak & Sosial'],
  ['/pengguna', 'Pengguna'],
]

function SidebarLink({ item, onClick }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
          isActive
            ? 'bg-primary text-white shadow-sm'
            : 'text-slate-300 hover:bg-white/10 hover:text-white'
        }`
      }
    >
      <Icon size={18} className="shrink-0" />
      <span className="flex-1">{item.label}</span>
      {item.badge ? (
        <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-dark">
          {item.badge}
        </span>
      ) : null}
    </NavLink>
  )
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { items: messages } = useRows('messages', MESSAGES, mapMessage, {
    column: 'created_at',
    ascending: false,
  })
  const unread = messages.filter((item) => !item.read).length
  const logout = async () => {
    setLoggingOut(true)
    try {
      await signOut()
      navigate('/login')
    } finally {
      setLoggingOut(false)
    }
  }
  const title = titleMap.find(([path]) => pathname.startsWith(path))?.[1] || 'Dashboard'

  const sidebar = (
    <div className="flex h-full flex-col bg-dark">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1">
          <img
            src={SITE.logo}
            alt={`Logo ${SITE.shortName}`}
            className="h-full w-full object-contain"
          />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-bold text-white">{SITE.shortName}</p>
          <p className="text-[11px] text-slate-400">Panel Dashboard</p>
        </div>
        <button
          type="button"
          className="ml-auto text-slate-400 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {section.label}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => (
                <SidebarLink
                  key={item.to}
                  item={item.to === '/pesan' ? { ...item, badge: unread || undefined } : item}
                  onClick={() => setMobileOpen(false)}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-3 py-3">
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          aria-busy={loggingOut || undefined}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loggingOut ? <Spinner size={18} /> : <LogOut size={18} />}
          {loggingOut ? 'Keluar...' : 'Keluar'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-bg-soft">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-dark/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[80%] shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-white/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-dark hover:bg-bg-soft lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu"
          >
            <Menu size={20} />
          </button>

          <div>
            <p className="text-[11px] text-muted">Panel Admin</p>
            <h2 className="text-sm font-bold text-dark">{title}</h2>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-dark transition hover:bg-bg-soft sm:flex"
            >
              <ExternalLink size={14} />
              Lihat Website
            </a>
            <div className="flex items-center gap-2 rounded-xl border border-border py-1 pl-1 pr-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                AD
              </div>
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-semibold text-dark">Admin Yayasan</p>
                <p className="text-[10px] text-muted">Super Admin</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
