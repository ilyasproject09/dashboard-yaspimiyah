import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarDays,
  Eye,
  FileText,
  GraduationCap,
  Images,
  Mail,
  Newspaper,
  Plus,
  TrendingDown,
  TrendingUp,
  Video,
  Wallet,
} from 'lucide-react'
import { Badge, Card, CardHeader, dateLabel, PageHeader } from '../components/ui.jsx'
import {
  ACTIVITIES,
  FACILITIES,
  GALLERY_PHOTOS,
  MESSAGES,
  NEWS,
  UNITS,
  VIDEOS,
} from '../data/mock.js'
import { useRows } from '../lib/useRows.js'
import { donationSummary, loadTransactions, rupiah } from '../lib/donations.js'
import {
  mapActivity,
  mapFacility,
  mapGalleryPhoto,
  mapMessage,
  mapNews,
  mapUnit,
  mapVideo,
} from '../lib/mappers.js'

const quickActions = [
  { label: 'Tulis Berita', to: '/berita', icon: Newspaper },
  { label: 'Tambah Agenda', to: '/kegiatan', icon: CalendarDays },
  { label: 'Unggah Foto', to: '/galeri', icon: Images },
  { label: 'Tambah Video', to: '/video', icon: Video },
]

export default function Overview() {
  const { items: news } = useRows('news', NEWS, mapNews, { column: 'date', ascending: false })
  const { items: activities } = useRows('activities', ACTIVITIES, mapActivity, {
    column: 'date',
    ascending: false,
  })
  const { items: photos } = useRows('gallery_photos', GALLERY_PHOTOS, mapGalleryPhoto)
  const { items: messages } = useRows('messages', MESSAGES, mapMessage, {
    column: 'created_at',
    ascending: false,
  })
  const { items: units } = useRows('units', UNITS, mapUnit, {
    column: 'sort_order',
    ascending: true,
  })
  const { items: facilities } = useRows('facilities', FACILITIES, mapFacility)
  const { items: videos } = useRows('videos', VIDEOS, mapVideo)
  // UI saja: saldo dibaca dari data transaksi donasi di browser.
  const donation = useMemo(() => donationSummary(loadTransactions()), [])

  const stats = [
    {
      label: 'Berita Terbit',
      value: news.filter((item) => item.status === 'published').length,
      icon: Newspaper,
      tone: 'bg-emerald-50 text-emerald-600',
      note: `${news.length} total berita`,
    },
    {
      label: 'Agenda Mendatang',
      value: activities.filter((item) => item.status === 'upcoming').length,
      icon: CalendarDays,
      tone: 'bg-amber-50 text-amber-600',
      note: `${activities.length} total agenda`,
    },
    {
      label: 'Foto Galeri',
      value: photos.length,
      icon: Images,
      tone: 'bg-sky-50 text-sky-600',
      note: `${units.length} unit pendidikan`,
    },
    {
      label: 'Pesan Belum Dibaca',
      value: messages.filter((item) => !item.read).length,
      icon: Mail,
      tone: 'bg-rose-50 text-rose-600',
      note: 'Perlu tindak lanjut',
    },
  ]

  const topNews = [...news].sort((a, b) => b.views - a.views).slice(0, 4)
  const upcoming = activities.filter((item) => item.status === 'upcoming')

  return (
    <div>
      <PageHeader
        title="Selamat datang, Admin"
        description="Ringkasan konten website Yayasan Pendidikan Islam Miftahul Hidayah."
        action={
          <Link
            to="/berita"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark"
          >
            <Plus size={16} />
            Tulis Berita
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Total Saldo</p>
              <span className="rounded-lg bg-primary/10 p-1.5 text-primary"><Wallet size={16} /></span>
            </div>
            <p className="text-xl font-extrabold text-dark">{rupiah(donation.balance)}</p>
            <p className="mt-1 text-xs text-muted">Saldo saat ini dari transaksi Selesai</p>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Total Pengeluaran</p>
              <span className="rounded-lg bg-red-50 p-1.5 text-red-500"><TrendingDown size={16} /></span>
            </div>
            <p className="text-xl font-extrabold text-dark">{rupiah(donation.keluar)}</p>
            <p className="mt-1 text-xs text-muted">Penyaluran dan pengeluaran selesai</p>
          </div>
        </Card>
        <Link to="/donasi" className="group block">
          <Card className="h-full border-primary/30 bg-primary/5 transition hover:border-primary hover:bg-primary/10">
            <div className="flex h-full flex-col justify-between p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Pintasan Donasi</p>
                <span className="rounded-lg bg-primary p-1.5 text-white"><Wallet size={16} /></span>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-dark">Kelola Uang Donasi</p>
                <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-primary">Buka halaman donasi <ArrowUpRight size={14} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></p>
              </div>
            </div>
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.label} className="p-4 sm:p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted">{item.label}</p>
                  <p className="mt-2 text-xl font-bold text-dark sm:text-2xl">{item.value}</p>
                  <p className="mt-1 text-[11px] text-muted">{item.note}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${item.tone}`}>
                  <Icon size={20} />
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Berita Terbaru"
            description="Konten yang tampil di halaman /berita"
            action={
              <Link
                to="/berita"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
              >
                Semua berita <ArrowUpRight size={14} />
              </Link>
            }
          />
          <div className="divide-y divide-border">
            {news.slice(0, 4).map((item) => (
              <div key={item.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg-soft text-primary">
                  <FileText size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-dark">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {item.category} · {dateLabel(item.date)} · {item.author}
                  </p>
                </div>
                <Badge tone={item.status === 'published' ? 'green' : 'yellow'}>
                  {item.status === 'published' ? 'Terbit' : 'Draft'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Agenda Mendatang"
            action={
              <Link
                to="/kegiatan"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
              >
                Kelola <ArrowUpRight size={14} />
              </Link>
            }
          />
          <div className="divide-y divide-border">
            {upcoming.map((item) => (
              <div key={item.id} className="px-5 py-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-primary">{dateLabel(item.date)}</p>
                  <Badge tone="blue">{item.category}</Badge>
                </div>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-dark">
                  {item.title}
                </p>
                <p className="mt-1 text-[11px] text-muted">{item.location}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Aksi Cepat" description="Pintasan pekerjaan yang sering dipakai" />
          <div className="grid grid-cols-2 gap-3 p-4 sm:gap-3 sm:p-5 lg:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <Link
                  key={action.label}
                  to={action.to}
                  className="flex flex-col items-start gap-2 rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-bg-soft"
                >
                  <span className="rounded-lg bg-primary/10 p-2 text-primary">
                    <Icon size={18} />
                  </span>
                  <span className="text-xs font-semibold text-dark">{action.label}</span>
                </Link>
              )
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Status Website" />
          <div className="space-y-3 px-5 py-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted">Halaman publik</span>
              <Badge tone="green">Aktif</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Unit pendidikan</span>
              <span className="font-semibold text-dark">{units.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Fasilitas</span>
              <span className="font-semibold text-dark">{facilities.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Video</span>
              <span className="font-semibold text-dark">{videos.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Total kunjungan berita</span>
              <span className="flex items-center gap-1 font-semibold text-dark">
                <TrendingUp size={14} className="text-emerald-600" />
                {news.reduce((total, item) => total + item.views, 0).toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-muted">Paling banyak dibaca</span>
              <span className="flex items-center gap-1 font-semibold text-dark">
                <Eye size={14} /> {(topNews[0]?.views || 0).toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-primary/5 p-3 text-xs text-primary">
              <GraduationCap size={16} />
              {units.length} unit pendidikan sudah terhubung ke halaman publik.
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
