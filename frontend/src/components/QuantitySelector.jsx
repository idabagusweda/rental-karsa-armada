export default function QuantitySelector({ quantity = 0, onChange, disabled = false, max = 100, label = 'Quantity' }) {
  const value = Math.max(0, Math.min(max, Math.floor(Number(quantity) || 0)))

  return (
    <div className="inline-flex items-center gap-2" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={disabled || value <= 0}
        className="w-9 h-9 rounded-lg border border-zinc-700 bg-zinc-900 text-white text-lg font-bold transition-colors hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed"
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
        className="w-9 h-9 rounded-lg border border-zinc-700 bg-zinc-900 text-white text-lg font-bold transition-colors hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label={`Tambah ${label}`}
      >
        +
      </button>
    </div>
  )
}
