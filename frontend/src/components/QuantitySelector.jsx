export default function QuantitySelector({ quantity = 0, onChange, disabled = false, max = 100, label = 'Quantity' }) {
  const value = Math.max(0, Math.min(max, Math.floor(Number(quantity) || 0)))

  return (
    <div className="inline-flex items-center gap-2" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={disabled || value <= 0}
        className="h-10 w-10 rounded-lg border border-zinc-700 bg-zinc-900 text-lg font-bold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9"
        aria-label={`Kurangi ${label}`}
      >
        −
      </button>
      <span className="min-w-6 text-center text-sm font-bold tabular-nums text-white" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        className="h-10 w-10 rounded-lg border border-zinc-700 bg-zinc-900 text-lg font-bold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9"
        aria-label={`Tambah ${label}`}
      >
        +
      </button>
    </div>
  )
}
