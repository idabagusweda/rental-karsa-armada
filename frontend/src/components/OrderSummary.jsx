import { useState } from 'react';
import { ChevronUp } from 'lucide-react';
import DateRange from './DateRange';
import { formatRupiah } from '../utils/format';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from './ui/sheet';

function UnitList({ lines }) {
  return (
    <ul className="divide-y divide-line">
      {lines.map((line, index) => {
        const name = line.name || line.vehicle?.name || 'Kendaraan';
        return (
          <li key={line.cart_item_id || line.id || index} className="py-4 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-bold leading-snug text-ink">{name}</p>
              <span className="shrink-0 text-sm font-black text-ink tnum">
                {formatRupiah(line.rentalSubtotal)}
              </span>
            </div>
            <DateRange
              start={line.start_date}
              end={line.end_date}
              days={line.days}
              className="mt-1 block text-xs font-medium text-ink-muted"
            />
            <p className="mt-1 text-xs text-ink-muted tnum">
              {formatRupiah(line.dailyRate)} x {line.days} hari
            </p>
            {(line.addons || []).map((addon, addonIndex) => (
              <div
                key={`${addon.addon_id || addon.addon_name}-${addonIndex}`}
                className="mt-1.5 flex items-start justify-between gap-3 text-xs text-ink-secondary"
              >
                <span>
                  + {addon.addon_name}
                  {Number(addon.quantity) > 1 ? ` x ${addon.quantity}` : ''}
                </span>
                <span className="shrink-0 font-semibold tnum">{formatRupiah(addon.price)}</span>
              </div>
            ))}
          </li>
        );
      })}
    </ul>
  );
}

function Totals({ lines, summary }) {
  return (
    <div className="space-y-2.5 text-sm">
      <div className="flex items-center justify-between gap-3 text-ink-muted">
        <span>Sewa kendaraan ({lines.length} unit)</span>
        <span className="font-semibold text-ink tnum">{formatRupiah(summary.rentalSubtotal)}</span>
      </div>
      <div className="flex items-center justify-between gap-3 text-ink-muted">
        <span>Layanan tambahan</span>
        <span className="font-semibold text-ink tnum">{formatRupiah(summary.addonsCost)}</span>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-base font-bold text-ink">Total</span>
        <span className="text-xl font-black text-ink tnum">{formatRupiah(summary.grandTotal)}</span>
      </div>
      <div className="rounded-xl bg-raised p-3.5">
        <div className="flex items-end justify-between gap-3">
          <span className="text-xs font-semibold text-ink-secondary">DP dibayar sekarang (30%)</span>
          <span className="text-lg font-black text-ink tnum">{formatRupiah(summary.dp)}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <span className="text-xs text-ink-muted">Sisa dibayar saat pelunasan (70%)</span>
          <span className="text-xs font-semibold text-ink-secondary tnum">
            {formatRupiah(summary.remaining)}
          </span>
        </div>
      </div>
    </div>
  );
}

function ActionButton({ label, type, onClick, disabled, loading, className = 'w-full' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`min-h-11 shrink-0 rounded-xl bg-white px-4 py-3 text-center font-semibold text-black shadow-sm transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {loading ? 'Memproses...' : label}
    </button>
  );
}

export default function OrderSummary({
  lines = [],
  summary,
  actionLabel = 'Lanjutkan',
  actionType = 'button',
  onAction,
  actionDisabled = false,
  actionLoading = false,
  helper = null,
  footnote = null,
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside
        className="hidden lg:block lg:h-full lg:min-h-[calc(100dvh-1.5rem)]"
        aria-label="Ringkasan biaya"
      >
        <div className="sticky top-[calc(var(--navbar-height)+1.5rem)] flex max-h-[calc(100dvh-var(--navbar-height)-3rem)] flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-sm">
          <div className="shrink-0 border-b border-line px-6 py-4">
            <h2 className="text-lg font-bold tracking-tight text-ink">Ringkasan Biaya</h2>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            <UnitList lines={lines} />
          </div>
          <div className="shrink-0 border-t border-line px-6 py-4">
            <Totals lines={lines} summary={summary} />
            <div className="mt-4">
              <ActionButton
                label={actionLabel}
                type={actionType}
                onClick={onAction}
                disabled={actionDisabled}
                loading={actionLoading}
              />
            </div>
            {helper && <p className="mt-2 text-center text-xs font-medium text-ink-muted">{helper}</p>}
            {footnote && <p className="mt-3 px-1 text-xs font-medium text-ink-secondary">{footnote}</p>}
          </div>
        </div>
      </aside>

      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-black/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {helper && (
          <p className="mx-auto w-full max-w-7xl px-4 pt-2 text-[11px] font-medium text-ink-muted sm:px-6">
            {helper}
          </p>
        )}
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="min-w-0 flex-1 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            aria-label="Lihat rincian biaya"
          >
            <span className="block text-[11px] font-semibold text-ink-muted">DP dibayar sekarang</span>
            <span className="flex items-center gap-1">
              <span className="truncate text-lg font-black text-ink tnum">{formatRupiah(summary.dp)}</span>
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
            </span>
          </button>
          <ActionButton
            label={actionLabel}
            type={actionType}
            onClick={onAction}
            disabled={actionDisabled}
            loading={actionLoading}
            className="min-w-36 max-w-44 px-3 text-xs leading-snug"
          />
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <div className="flex h-full flex-col">
            <SheetHeader className="border-b border-line px-5 py-4">
              <SheetTitle>Ringkasan Biaya</SheetTitle>
              <SheetDescription>{lines.length} unit kendaraan</SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <UnitList lines={lines} />
              <div className="mt-4 border-t border-line pt-4">
                <Totals lines={lines} summary={summary} />
              </div>
              {helper && <p className="mt-3 text-xs font-medium text-ink-muted">{helper}</p>}
              {footnote && <p className="mt-4 text-xs font-medium text-ink-secondary">{footnote}</p>}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
