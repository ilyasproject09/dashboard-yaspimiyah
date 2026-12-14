import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { getSession, isSupabaseConfigured } from './lib/supabase.js'
import Layout from './components/Layout.jsx'
import { ToastProvider } from './components/ui.jsx'
import LoadingOverlay, { LoadingCenter } from './components/LoadingOverlay.jsx'
import Login from './pages/Login.jsx'
import Overview from './pages/Overview.jsx'
import News from './pages/News.jsx'
import Activities from './pages/Activities.jsx'
import Gallery from './pages/Gallery.jsx'
import Videos from './pages/Videos.jsx'
import Facilities from './pages/Facilities.jsx'
import Profile from './pages/Profile.jsx'
import Structure from './pages/Structure.jsx'
import Units from './pages/Units.jsx'
import UnitDetail from './pages/UnitDetail.jsx'
import Messages from './pages/Messages.jsx'
import Settings from './pages/Settings.jsx'
import Contact from './pages/Contact.jsx'
import Users from './pages/Users.jsx'
import Donations from './pages/Donations.jsx'

function ProtectedLayout() {
  const [status, setStatus] = useState(isSupabaseConfigured ? 'checking' : 'ok')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    getSession().then((session) => setStatus(session ? 'ok' : 'denied')).catch(() => setStatus('denied'))
  }, [])

  if (status === 'checking') {
    return <LoadingCenter text="Memeriksa sesi login..." />
  }
  if (status === 'denied') {
    return <Navigate to="/login" replace />
  }
  return <Layout />
}

export default function App() {
  return (
    <ToastProvider>
      <LoadingOverlay />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedLayout />}>
            <Route index element={<Overview />} />
            <Route path="/berita" element={<News />} />
            <Route path="/kegiatan" element={<Activities />} />
            <Route path="/galeri" element={<Gallery />} />
            <Route path="/video" element={<Videos />} />
            <Route path="/fasilitas" element={<Facilities />} />
            <Route path="/profil" element={<Profile />} />
            <Route path="/struktur" element={<Structure />} />
            <Route path="/unit" element={<Units />} />
            <Route path="/unit/:slug" element={<UnitDetail />} />
            <Route path="/pesan" element={<Messages />} />
            <Route path="/donasi" element={<Donations />} />
            <Route path="/pengaturan" element={<Settings />} />
            <Route path="/kontak" element={<Contact />} />
            <Route path="/pengguna" element={<Users />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  )
}
