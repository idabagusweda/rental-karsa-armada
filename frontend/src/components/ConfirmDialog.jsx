import { useEffect, useRef } from 'react'
import { Button } from './ui/button'

/**
 * Modal konfirmasi in-design untuk aksi destruktif.
 * Pengganti window.confirm() native agar konsisten dengan tema gelap aplikasi.
 *
 * Props:
 * - isOpen: boolean
 * - onClose: () => void
 * - onConfirm: () => void
 * - title: string (judul modal)
 * - message: string (pesan konfirmasi)
 * - confirmLabel: string (default "Ya, Lanjutkan")
 * - cancelLabel: string (default "Batal")
 * - confirmStyle: "danger" | "warning" | "primary" (default "danger")
 * - loading: boolean (state loading saat aksi sedang diproses)
 */
export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  confirmStyle = 'danger',
  loading = false,
}) {
  const confirmButtonRef = useRef(null)
  const modalRef = useRef(null)

  // Focus trap: fokuskan tombol konfirmasi saat modal dibuka
  useEffect(() => {
    if (isOpen && confirmButtonRef.current) {
      setTimeout(() => confirmButtonRef.current?.focus(), 50)
    }
  }, [isOpen])

  // ESC untuk tutup
  useEffect(() => {
    if (!isOpen) return
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !loading) onClose()
    }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [isOpen, loading, onClose])

  if (!isOpen) return null

  const confirmVariant =
    confirmStyle === 'danger'
      ? 'destructive'
      : confirmStyle === 'primary'
        ? 'default'
        : 'secondary'

  const confirmExtraClass =
    confirmStyle === 'warning'
      ? 'text-warning border-warning/40 hover:bg-warning-soft'
      : ''

  const iconStyle = {
    danger: 'bg-red-950/60 text-red-400 border-red-800/60',
    warning: 'bg-amber-950/60 text-amber-400 border-amber-800/60',
    primary: 'bg-zinc-800 text-white border-zinc-700',
  }[confirmStyle]

  const iconPath = {
    danger: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
    warning: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
    primary: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  }[confirmStyle]

  return (
    // Overlay: klik di luar modal untuk tutup (kecuali sedang loading)
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={() => !loading && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
    >
      <div
        ref={modalRef}
        className="bg-card border border-line rounded-2xl shadow-2xl max-w-md w-full p-6 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          {/* Icon sesuai jenis konfirmasi */}
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${iconStyle}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={iconPath} />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h3 id="confirm-dialog-title" className="text-lg font-bold text-ink mb-2">
              {title}
            </h3>
            <p id="confirm-dialog-message" className="text-sm text-ink-secondary leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        <div className="flex gap-3 mt-6 justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            ref={confirmButtonRef}
            type="button"
            onClick={onConfirm}
            loading={loading}
            variant={confirmVariant}
            className={confirmExtraClass}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
