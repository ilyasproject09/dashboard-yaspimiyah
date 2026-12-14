import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { Spinner } from './LoadingOverlay.jsx'

const cx = (...classes) => classes.filter(Boolean).join(' ')

/* ---------- Button ---------- */
const buttonStyles = {
  primary: 'bg-primary text-white hover:bg-primary-dark shadow-sm',
  secondary: 'bg-white text-dark border border-border hover:bg-bg-soft',
  warning: 'bg-amber-400 text-dark border border-amber-400 hover:bg-amber-300 shadow-sm',
  ghost: 'text-dark hover:bg-bg-soft',
  danger: 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100',
}

const buttonSizes = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  loading = false,
  loadingText,
  children,
  disabled,
  ...props
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed',
        buttonStyles[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Spinner size={16} /> : null}
      {loading ? loadingText || children : children}
    </button>
  )
}

/* ---------- Card ---------- */
export function Card({ className, children }) {
  return (
    <div className={cx('bg-white rounded-2xl border border-border shadow-sm', className)}>
      {children}
    </div>
  )
}

export function CardHeader({ title, description, action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-border">
      <div>
        <h2 className="font-bold text-dark">{title}</h2>
        {description && <p className="text-xs text-muted mt-0.5">{description}</p>}
      </div>
      {action}
    </div>
  )
}

/* ---------- Badge ---------- */
const badgeStyles = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  yellow: 'bg-amber-50 text-amber-700 border-amber-200',
  gray: 'bg-slate-100 text-slate-600 border-slate-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
  red: 'bg-red-50 text-red-600 border-red-200',
}

export function Badge({ tone = 'gray', children, className }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
        badgeStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/* ---------- Form ---------- */
export function Field({ label, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      {label && (
        <span className="block mb-1.5 text-xs font-semibold text-dark">{label}</span>
      )}
      {children}
      {hint && <span className="block mt-1 text-[11px] text-muted">{hint}</span>}
    </label>
  )
}

const controlClass =
  'w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-dark outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 placeholder:text-slate-400'

export function Input({ className, ...props }) {
  return <input className={cx(controlClass, className)} {...props} />
}

export function Textarea({ className, ...props }) {
  return <textarea className={cx(controlClass, 'resize-y min-h-24', className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cx(controlClass, 'pr-8', className)} {...props}>
      {children}
    </select>
  )
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-sm text-dark"
    >
      <span
        className={cx(
          'relative h-6 w-11 rounded-full transition',
          checked ? 'bg-primary' : 'bg-slate-300',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </span>
      {label}
    </button>
  )
}

/* ---------- Page header ---------- */
export function PageHeader({ title, description, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-dark">{title}</h1>
        {description && <p className="text-sm text-muted mt-1 max-w-2xl">{description}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  )
}

/* ---------- Modal ---------- */
export function Modal({ open, onClose, title, description, children, footer, wide }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-dark/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className={cx(
          'relative flex max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden bg-white rounded-2xl shadow-xl',
          wide ? 'max-w-3xl' : 'max-w-xl',
        )}
      >
        <div className="shrink-0 flex items-start justify-between gap-4 px-5 py-4 border-b border-border">
          <div>
            <h2 className="font-bold text-dark">{title}</h2>
            {description && <p className="text-xs text-muted mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:bg-bg-soft hover:text-dark"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="shrink-0 flex justify-end gap-2 px-5 py-4 border-t border-border bg-bg-soft/50 rounded-b-2xl">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- Empty state ---------- */
export function EmptyState({ icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <div className="mb-3 text-slate-300">{icon}</div>}
      <p className="font-semibold text-dark">{title}</p>
      {description && <p className="text-sm text-muted mt-1 max-w-sm">{description}</p>}
    </div>
  )
}

/* ---------- Toast ---------- */
const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const show = useCallback((message) => {
    setToast(message)
    setTimeout(() => setToast(null), 2500)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 rounded-xl bg-dark text-white px-4 py-2.5 text-sm shadow-lg">
          <CheckCircle2 size={16} className="text-emerald-400" />
          {toast}
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  return ctx || (() => {})
}

/* ---------- Utils ---------- */
export const dateLabel = (iso) => {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}
