import { useEffect, useState } from 'react'
import { useToast } from '../context/ToastContext'

function ToastItem({ toast, onRemove }) {
  const [isEntering, setIsEntering] = useState(true)
  const [isExiting, setIsExiting] = useState(false)

  // Animasi entry: frame pertama entering=true (translate-x-full), lalu langsung false (slide masuk)
  useEffect(() => {
    const enterFrame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setIsEntering(false))
    })
    return () => cancelAnimationFrame(enterFrame)
  }, [])

  // Animasi exit: mulai 300ms sebelum remove agar slide keluar selesai
  useEffect(() => {
    if (toast.duration > 0) {
      const exitTimer = setTimeout(() => {
        setIsExiting(true)
      }, toast.duration - 300)
      return () => clearTimeout(exitTimer)
    }
  }, [toast.duration])

  const handleClose = () => {
    setIsExiting(true)
    setTimeout(() => onRemove(toast.id), 300)
  }

  // Setiap tipe punya: bg (background), accent (border kiri), iconColor, textColor, iconPath
  const styles = {
    success: {
      bg: 'bg-zinc-900 border border-zinc-800',
      accent: 'border-l-4 border-l-emerald-500',
      iconColor: 'text-emerald-400',
      textColor: 'text-zinc-100',
      iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
    },
    error: {
      bg: 'bg-zinc-900 border border-zinc-800',
      accent: 'border-l-4 border-l-red-500',
      iconColor: 'text-red-400',
      textColor: 'text-zinc-100',
      iconPath: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
    },
    warning: {
      bg: 'bg-zinc-900 border border-zinc-800',
      accent: 'border-l-4 border-l-amber-500',
      iconColor: 'text-amber-400',
      textColor: 'text-zinc-100',
      iconPath: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
    },
    info: {
      bg: 'bg-zinc-900 border border-zinc-800',
      accent: 'border-l-4 border-l-blue-500',
      iconColor: 'text-blue-400',
      textColor: 'text-zinc-100',
      iconPath: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    },
  }

  const style = styles[toast.type] || styles.info

  // State transisi animasi
  const transitionClass = isExiting
    ? 'opacity-0 translate-x-full'
    : isEntering
    ? 'opacity-0 translate-x-8'
    : 'opacity-100 translate-x-0'

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-xl shadow-lg transition-all duration-300 ${style.bg} ${style.accent} ${transitionClass}`}
      role="alert"
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      {/* Icon semantik per tipe */}
      <svg
        className={`w-5 h-5 shrink-0 mt-0.5 ${style.iconColor}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={style.iconPath} />
      </svg>

      <p className={`flex-1 text-sm font-semibold leading-snug ${style.textColor}`}>
        {toast.message}
      </p>

      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action.onClick?.()
            handleClose()
          }}
          className="shrink-0 rounded-lg px-2 py-1 text-xs font-bold text-white underline underline-offset-2 hover:bg-white/10"
        >
          {toast.action.label}
        </button>
      )}

      <button
        onClick={handleClose}
        className="shrink-0 w-5 h-5 flex items-center justify-center text-zinc-500 hover:text-zinc-200 transition-colors mt-0.5"
        aria-label="Tutup notifikasi"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

export default function Toast() {
  const { toasts, removeToast } = useToast()

  if (toasts.length === 0) return null

  return (
    // F-17: posisi responsif — bottom di mobile, top-right di sm+
    // w-[calc(100vw-2rem)] agar tidak overflow di iPhone SE (375px)
    <div
      className="fixed z-50 space-y-3 pointer-events-none
        bottom-4 left-1/2 -translate-x-1/2 w-[calc(100vw-2rem)] max-w-sm
        sm:bottom-auto sm:top-20 sm:left-auto sm:right-4 sm:translate-x-0"
      aria-label="Notifikasi"
    >
      {toasts.map(toast => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} onRemove={removeToast} />
        </div>
      ))}
    </div>
  )
}
