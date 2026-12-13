import { useSyncExternalStore } from 'react'
import { Loader2 } from 'lucide-react'
import { getLoadingState, subscribeLoading } from '../lib/loading.js'

export function Spinner({ size = 18, className = '' }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />
}

export function LoadingCenter({ text = 'Memuat data...', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 text-center ${className}`} role="status">
      <Spinner size={34} className="text-primary" />
      <p className="mt-3 text-sm font-semibold text-muted">{text}</p>
    </div>
  )
}

// Overlay layar penuh saat operasi async dashboard berjalan.
export default function LoadingOverlay() {
  const state = useSyncExternalStore(subscribeLoading, getLoadingState)
  if (!state.loading) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-dark/40 backdrop-blur-sm"
      role="status"
      aria-live="polite"
      aria-label={state.message || 'Memuat'}
    >
      <div className="flex flex-col items-center rounded-2xl bg-white px-8 py-7 shadow-xl">
        <Spinner size={36} className="text-primary" />
        <p className="mt-4 text-sm font-semibold text-dark">{state.message || 'Memuat...'}</p>
        <p className="mt-1 text-xs text-muted">Mohon tunggu sebentar.</p>
      </div>
    </div>
  )
}
