import { Star } from "lucide-react";
import { cn } from "../../lib/utils";

const STAR_SIZES = {
  xs: "h-3 w-3",
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

const VALUE_SIZES = {
  xs: "text-[10px]",
  sm: "text-[11px]",
  md: "text-xs",
  lg: "text-sm",
};

function formatRating(value) {
  return Number(value).toFixed(1).replace(".", ",");
}

/**
 * Satu-satunya komponen bintang rating untuk sisi pelanggan.
 * Bintang terisi putih, kosong berupa garis redup, dan nilai pecahan
 * ditampilkan dengan clip selebar persentase bintang.
 */
function StarRating({
  rating = 0,
  size = "md",
  showValue = false,
  count = null,
  emptyLabel = null,
  decimals = 1,
  className,
  valueClassName,
}) {
  const value = Number(rating);
  const hasRating = Number.isFinite(value) && value > 0;
  const starSize = STAR_SIZES[size] || STAR_SIZES.md;

  if (!hasRating && emptyLabel) {
    return (
      <span
        className={cn(
          "inline-flex min-h-5 items-center text-xs font-medium text-ink-muted",
          className,
        )}
      >
        {emptyLabel}
      </span>
    );
  }

  const displayValue = hasRating
    ? decimals === 0
      ? String(Math.round(value))
      : formatRating(value)
    : "0,0";

  return (
    <span
      className={cn("inline-flex min-h-5 items-center gap-1.5", className)}
      aria-label={
        hasRating
          ? `Rating ${displayValue} dari 5${count != null ? `, ${count} ulasan` : ""}`
          : "Belum ada ulasan"
      }
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = Math.max(0, Math.min(1, value - (star - 1))) * 100;
          return (
            <span key={star} className="relative inline-flex shrink-0">
              <Star
                className={cn(starSize, "text-line-strong")}
                fill="none"
                strokeWidth={1.6}
              />
              {fill > 0 && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${fill}%` }}
                >
                  <Star
                    className={cn(starSize, "max-w-none text-ink")}
                    fill="currentColor"
                    strokeWidth={1.6}
                  />
                </span>
              )}
            </span>
          );
        })}
      </span>

      {showValue && (
        <span
          className={cn(
            "font-semibold leading-none text-ink-secondary tnum",
            VALUE_SIZES[size] || VALUE_SIZES.md,
            valueClassName,
          )}
        >
          {displayValue}/5
        </span>
      )}

      {count != null && (
        <span className="text-[11px] leading-none text-ink-muted tnum">
          ({count})
        </span>
      )}
    </span>
  );
}

export { StarRating };
export default StarRating;
