// Mengubah baris Supabase (snake_case) menjadi bentuk data yang dipakai halaman.
import { UNITS as FALLBACK_UNITS } from '../data/mock.js'

export function formatDateLabel(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
}

export function slugify(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// Jumlah siswa (input manual admin) adalah sumber kebenaran untuk angka
// siswa/santri/peserta didik di kartu statistik. Sinkronkan ke stats[]
// supaya dashboard dan website menampilkan angka yang sama.
const STUDENT_LABEL = /santri|siswa|peserta didik/i

export function withStudentCount(stats, students) {
  const list = Array.isArray(stats) ? stats : []
  const count = Number(students) || 0
  if (!count) return list.map((stat) => ({ ...stat, value: String(stat?.value ?? '') }))
  if (list.some((stat) => STUDENT_LABEL.test(String(stat?.label || '')))) {
    return list.map((stat) =>
      STUDENT_LABEL.test(String(stat?.label || '')) ? { ...stat, value: String(count) } : stat,
    )
  }
  return [{ id: 1, label: 'Siswa', value: String(count) }, ...list]
}

export function mapNews(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt || '',
    content: row.content || [],
    category: row.category || '',
    date: row.date,
    dateLabel: row.date_label || formatDateLabel(row.date),
    author: row.author || '',
    authorRole: row.author_role || '',
    readTime: row.read_time || '',
    views: row.views || 0,
    image: row.image || '',
    tagColor: row.tag_color || 'bg-primary',
    tagText: row.tag_text || '',
    status: row.status || 'draft',
  }
}

export function toNewsRow(item) {
  // date_label selalu dihitung dari date. Form dashboard tidak punya kolom
  // label sendiri, jadi label lama tidak boleh ikut tersimpan saat tanggal diubah.
  const date = item.date || new Date().toISOString().slice(0, 10)
  return {
    slug: item.slug || slugify(item.title),
    title: item.title,
    excerpt: item.excerpt || '',
    content: item.content || [],
    category: item.category || '',
    date,
    date_label: formatDateLabel(date),
    author: item.author || '',
    author_role: item.authorRole || '',
    read_time: item.readTime || '',
    views: item.views || 0,
    image: item.image || '',
    tag_color: item.tagColor || 'bg-primary',
    tag_text: item.tagText || '',
    status: item.status || 'draft',
  }
}

export function mapActivity(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category || '',
    division: row.division || '',
    status: row.status || 'upcoming',
    date: row.date,
    dateLabel: row.date_label || formatDateLabel(row.date),
    time: row.time || '',
    location: row.location || '',
    image: row.image || '',
    excerpt: row.excerpt || '',
    content: row.content || [],
    agenda: row.agenda || [],
    tag: row.tag || '',
    badgeColor: row.badge_color || 'bg-primary',
    featured: Boolean(row.featured),
  }
}

export function toActivityRow(item) {
  // Sama seperti berita: date_label dihitung ulang dari date supaya website
  // tidak menampilkan tanggal lama setelah agenda diubah dari dashboard.
  const date = item.date || new Date().toISOString().slice(0, 10)
  return {
    slug: item.slug || slugify(item.title),
    title: item.title,
    category: item.category || '',
    division: item.division || '',
    status: item.status || 'upcoming',
    date,
    date_label: formatDateLabel(date),
    time: item.time || '',
    location: item.location || '',
    image: item.image || '',
    excerpt: item.excerpt || '',
    content: item.content || [],
    agenda: item.agenda || [],
    tag: item.tag || '',
    badge_color: item.badgeColor || 'bg-primary',
    featured: Boolean(item.featured),
  }
}

export function mapUnit(row) {
  const data = row.data || {}
  const fallback = FALLBACK_UNITS.find((item) => item.slug === row.slug) || {}
  const hasData = (key) => Object.hasOwn(data, key) && data[key] !== undefined
  const pick = (value, fallbackValue) =>
    value !== undefined && value !== null && value !== '' ? value : fallbackValue
  const programs = hasData('programs') ? (Array.isArray(data.programs) ? data.programs : []) : fallback.programs || []
  const fallbackLeader = fallback.leaderInfo || (fallback.leader && typeof fallback.leader === 'object' ? fallback.leader : { name: fallback.leader || '' })
  const leader = {
    ...fallbackLeader,
    ...(data.leader || {}),
    name: row.leader_name || data.leader?.name || fallbackLeader.name || '',
    photo: data.leader?.photo || fallbackLeader.photo || '',
    role: data.leader?.role || fallbackLeader.role || '',
  }
  return {
    ...data,
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.short_name || fallback.shortName || '',
    level: row.level || fallback.level || '',
    leader: leader.name,
    tagline: row.tagline || data.tagline || fallback.tagline || '',
    description: row.description || fallback.description || '',
    logo: row.logo || fallback.logo || '',
    heroImage: row.hero_image || fallback.heroImage || '',
    published: Boolean(row.published),
    students: Number(row.students) > 0 ? Number(row.students) : fallback.students || 0,
    programCount: programs.length || row.program_count || fallback.programCount || 0,
    sortOrder: row.sort_order || 0,
    features: pick(data.features, fallback.features) || [],
    stats: withStudentCount(pick(data.stats, fallback.stats) || [], Number(row.students) > 0 ? Number(row.students) : fallback.students || 0),
    programLabel: pick(data.programLabel, fallback.programLabel) || '',
    programsTitle: pick(data.programsTitle, fallback.programsTitle) || '',
    programsText: pick(data.programsText, fallback.programsText) || '',
    programs,
    leaderInfo: leader,
    // Kunci yang ada di database menang penuh, termasuk null/kosong.
    // Kunci yang tidak ada memakai data cadangan per unit.
    speech: hasData('speech') ? data.speech ?? null : fallback.speech ?? null,
    profile: pick(data.profile, fallback.profile) || { title: '', subtitle: '', items: [] },
    curriculum: hasData('curriculum') ? data.curriculum ?? null : fallback.curriculum ?? null,
    extra: hasData('extra') ? data.extra ?? null : fallback.extra ?? null,
    emis: hasData('emis') ? data.emis ?? null : fallback.emis ?? null,
    data,
  }
}

export function toUnitRow(unit) {
  const students = Math.max(0, Math.trunc(Number(unit.students) || 0))
  const data = {
    ...(unit.data || {}),
    features: unit.features,
    stats: withStudentCount(unit.stats, students),
    programLabel: unit.programLabel,
    programsTitle: unit.programsTitle,
    programsText: unit.programsText,
    programs: unit.programs,
    leader: {
      ...(unit.leaderInfo || {}),
      ...(unit.data?.leader || {}),
      name: unit.leader || unit.leaderInfo?.name || unit.data?.leader?.name || '',
      photo: unit.data?.leader?.photo || unit.leaderInfo?.photo || '',
      role: unit.leaderInfo?.role || unit.data?.leader?.role || '',
    },
    speech: unit.speech,
    profile: unit.profile,
    curriculum: unit.curriculum,
    extra: unit.extra,
    emis: unit.emis,
  }
  return {
    slug: unit.slug,
    name: unit.name,
    short_name: unit.shortName || '',
    level: unit.level || '',
    leader_name: unit.leader || '',
    tagline: unit.tagline || '',
    description: unit.description || '',
    logo: unit.logo || '',
    hero_image: unit.heroImage || '',
    published: Boolean(unit.published),
    students,
    program_count: Number(unit.programCount) || 0,
    sort_order: Number(unit.sortOrder) || 0,
    data,
  }
}

export function mapGalleryDivision(row) {
  return {
    id: row.id,
    name: row.name,
    title: row.title || '',
    description: row.description || '',
    cover: row.cover || '',
    unitSlug: row.unit_slug,
    sortOrder: row.sort_order || 0,
  }
}

export function mapGalleryPhoto(row) {
  return {
    id: row.id,
    division: row.division_id,
    title: row.title || '',
    description: row.description || '',
    src: row.src || '',
    sortOrder: row.sort_order || 0,
  }
}

export function mapVideo(row) {
  return {
    id: row.id,
    title: row.title,
    division: row.division || '',
    file: row.file || '',
    thumbnail: row.thumbnail || '',
    duration: row.duration || '',
    description: row.description || '',
    // Dipakai tombol "Tampil di Beranda" pada halaman Video.
    featured: Boolean(row.featured),
    sortOrder: row.sort_order || 0,
  }
}

export function mapFacility(row) {
  return {
    id: row.id,
    title: row.title,
    text: row.text || '',
    image: row.image || '',
    sortOrder: row.sort_order || 0,
  }
}

export function mapPerson(row) {
  return {
    id: row.id,
    name: row.name,
    role: row.role || '',
    level: row.level || 'Unit',
    unit: row.unit || 'Yayasan',
    description: row.description || '',
    photo: row.photo || '',
    sortOrder: row.sort_order || 0,
  }
}

export function mapMessage(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    message: row.message || '',
    read: Boolean(row.read),
    date: new Date(row.created_at).toLocaleString('id-ID', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
  }
}

export function mapProfileUser(row) {
  return {
    id: row.id,
    name: row.name || row.email,
    email: row.email || '',
    role: row.role || 'Editor',
    status: row.status || 'active',
    lastLogin: row.last_login
      ? new Date(row.last_login).toLocaleString('id-ID', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '-',
  }
}

export function mapSettings(row) {
  return {
    site: {
      shortName: row.short_name || '',
      name: row.name || '',
      tagline: row.tagline || '',
      foundedYear: row.founded_year || 2000,
      logo: row.logo || '',
      description: row.description || '',
      metaDescription: row.meta_description || '',
    },
    hero: normalizeHero(row.hero || {}),
    cta: row.cta || {},
    contact: row.contact || {},
    about: row.about || {},
    profile: row.profile || {},
    stats: row.stats_home || [],
    vision: row.vision || '',
    missions: row.missions || [],
    values: row.values_list || [],
    history: row.history || [],
    emis: row.emis || {},
  }
}

// Hero dari website memakai array baris. Form dashboard memakai teks satu kolom.
function normalizeHero(hero) {
  const titleLines = Array.isArray(hero.titleLines)
    ? hero.titleLines.join('\n')
    : hero.titleLines || ''
  return { ...hero, titleLines }
}

export function heroToJson(hero) {
  const titleLines = Array.isArray(hero.titleLines)
    ? hero.titleLines
    : String(hero.titleLines || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
  return { ...hero, titleLines }
}
