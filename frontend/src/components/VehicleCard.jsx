import { Link } from 'react-router-dom'
import { formatRupiah } from '../utils/format'
import { shortCategoryName } from '../utils/category'
import VehicleImage from './VehicleImage'
import StarRating from './ui/star-rating'
import { Button } from './ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip'
import { getStatusEntry } from '../lib/status-dictionary'

function VehicleCard({ vehicle }) {
  const isAvailable = vehicle.status === 'available'
  const categoryLabel = shortCategoryName(vehicle)
  const categoryFull =
    vehicle.category_name || vehicle.category?.name || categoryLabel
  const unavailableLabel =
    getStatusEntry('vehicle', vehicle.status)?.customerLabel || 'Belum tersedia'
  const rating =
    vehicle.average_rating !== null && vehicle.average_rating !== undefined
      ? Number(vehicle.average_rating)
      : null
  const reviewCount =
    vehicle.reviews_count !== null && vehicle.reviews_count !== undefined
      ? Number(vehicle.reviews_count)
      : null
  const detailHref = `/vehicles/${vehicle.id}`

  return (
    <article
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card transition-colors duration-200 hover:border-line-strong"
      data-purpose="vehicle-card"
    >
      <div className="relative aspect-16/10 shrink-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_38%,rgba(255,255,255,0.08),transparent_68%)]">
        <div
          className="absolute bottom-4 left-1/2 h-3 w-32 -translate-x-1/2 rounded-full bg-black/70 blur-md"
          aria-hidden="true"
        />

        <Link
          to={detailHref}
          aria-label={`Lihat detail ${vehicle.name}`}
          className="absolute inset-0 z-0 flex items-center justify-center rounded-2xl p-6 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
        >
          <VehicleImage
            vehicle={vehicle}
            className={[
              'h-full w-full object-contain transition-transform duration-300 group-hover:scale-105',
              'drop-shadow-[0_18px_18px_rgba(0,0,0,0.55)]',
              isAvailable ? '' : 'opacity-60 grayscale',
            ].join(' ')}
          />
          {!isAvailable && (
            <span className="absolute inset-0 bg-bg/20" aria-hidden="true" />
          )}
        </Link>
      </div>

      <div className="flex grow flex-col p-5">
        <h3
          className="line-clamp-1 text-base font-bold leading-snug text-ink"
          title={vehicle.name}
        >
          <Link
            to={detailHref}
            className="rounded transition-colors hover:text-ink-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {vehicle.name}
          </Link>
        </h3>

        <div className="mt-1.5 flex items-center gap-2 overflow-hidden whitespace-nowrap text-xs text-ink-muted">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="max-w-[10rem] cursor-default truncate">
                  {categoryLabel}
                </span>
              </TooltipTrigger>
              <TooltipContent>{categoryFull}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <span aria-hidden="true" className="text-line-strong">
            •
          </span>
          <span className="truncate font-mono uppercase tracking-tight text-ink-secondary">
            {vehicle.license_plate}
          </span>
        </div>

        <div className="mt-3 min-h-5">
          {rating !== null && rating > 0 ? (
            <StarRating
              rating={rating}
              size="sm"
              showValue
              count={reviewCount}
            />
          ) : (
            <StarRating emptyLabel="Belum ada ulasan" size="sm" />
          )}
        </div>

        <div className="mt-auto border-t border-line pt-4">
          <div className="mb-4 flex items-baseline gap-1.5">
            <span className="text-lg font-bold leading-none text-ink tnum">
              {formatRupiah(vehicle.daily_rate)}
            </span>
            <span className="text-xs font-medium text-ink-muted">/hari</span>
          </div>

          {isAvailable ? (
            <Button asChild className="w-full">
              <Link to={detailHref}>Pesan Sekarang</Link>
            </Button>
          ) : (
            <Button
              variant="secondary"
              disabled
              className="w-full border-line text-ink-muted disabled:opacity-100"
            >
              {unavailableLabel}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

export default VehicleCard
