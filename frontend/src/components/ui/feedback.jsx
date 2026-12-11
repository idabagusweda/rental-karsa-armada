import { CircleAlert, Inbox, CheckCircle2, X } from "lucide-react";
import { cn } from "../../lib/utils";

/**
 * Umpan balik seragam untuk seluruh halaman admin: banner galat dengan
 * aksi "Coba Lagi", banner sukses, dan empty state yang menjelaskan
 * langkah berikutnya (bukan hanya "tidak ada data").
 */
export function ErrorBanner({ message, onRetry, className }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        "mb-5 flex items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft px-4 py-3 text-sm text-danger",
        className,
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        <CircleAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="font-medium">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg border border-danger/40 px-3 py-1 text-xs font-semibold hover:bg-danger/10"
        >
          Coba Lagi
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({ message, onClose, className }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className={cn(
        "mb-5 flex items-center justify-between gap-3 rounded-xl border border-success/40 bg-success-soft px-4 py-3 text-sm font-medium text-success",
        className,
      )}
    >
      <span className="flex items-center gap-2 min-w-0">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        {message}
      </span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="shrink-0 rounded-md p-1 hover:bg-success/10"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  className,
}) {
  return (
    <div className={cn("px-6 py-16 text-center", className)}>
      <Icon
        className="w-10 h-10 mx-auto text-line-strong mb-3"
        aria-hidden="true"
      />
      <p className="text-sm font-semibold text-ink-secondary">{title}</p>
      {description && (
        <p className="text-[13px] text-ink-muted mt-1 max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
