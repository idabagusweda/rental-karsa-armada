import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { getCategories, getVehicles } from '../api/vehicleService'
import VehicleCard from '../components/VehicleCard'
import { SkeletonCardGrid } from '../components/SkeletonCard'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Checkbox } from '../components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group'
import { Slider } from '../components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../components/ui/sheet'
import { EmptyState, ErrorBanner } from '../components/ui/feedback'
import StarRating from '../components/ui/star-rating'
import { formatRupiah } from '../utils/format'
import { shortCategoryName } from '../utils/category'
import { cn } from '../lib/utils'

const PER_PAGE = 9
const DEFAULT_SORT = 'price_asc'
const numberFormatter = new Intl.NumberFormat('id-ID')

function formatThousands(value) {
  return numberFormatter.format(Number(value) || 0)
}

// "Rekomendasi" tetap di urutan teratas, tetapi belum punya aturan urut
// yang terdefinisi di kode (hanya mempertahankan urutan API), sehingga
// default halaman tetap harga terendah.
const SORT_OPTIONS = [
  { value: 'recommended', label: 'Rekomendasi' },
  { value: 'price_asc', label: 'Harga: Terendah ke Tertinggi' },
  { value: 'price_desc', label: 'Harga: Tertinggi ke Terendah' },
  { value: 'rating_desc', label: 'Rating Tertinggi' },
]

const RATING_OPTIONS = [
  { value: '4', label: '4 ke atas' },
  { value: '3', label: '3 ke atas' },
]

// Tautan lama 4,5 atau 4,8 dibulatkan ke ambang bulat di bawahnya.
function normalizeRating(value) {
  const numeric = Number.parseFloat(value)
  if (!Number.isFinite(numeric)) return ''
  if (numeric >= 4) return '4'
  if (numeric >= 3) return '3'
  return ''
}

function FilterSection({ title, children, className }) {
  return (
    <section className={cn('space-y-3', className)}>
      <h2 className="text-2xs font-bold uppercase tracking-wider text-ink">
        {title}
      </h2>
      {children}
    </section>
  )
}

function CategoryOption({ id, value, label, count }) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-1.5 py-2.5 text-sm text-ink-secondary transition-colors hover:bg-raised/70 hover:text-ink"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <RadioGroupItem id={id} value={value} />
        <span className="truncate">{label}</span>
      </span>
      <span className="shrink-0 text-2xs font-medium text-ink-muted tnum">
        {count}
      </span>
    </label>
  )
}

function RatingOption({ id, value, label }) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-1.5 py-2.5 text-sm text-ink-secondary transition-colors hover:bg-raised/70 hover:text-ink"
    >
      <RadioGroupItem id={id} value={value} />
      {value === 'all' ? (
        <span className="truncate">Semua rating</span>
      ) : (
        <>
          <StarRating rating={Number(value)} size="xs" className="shrink-0" />
          <span className="truncate font-medium">{label}</span>
        </>
      )}
    </label>
  )
}

function FilterChip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1 text-xs font-medium text-ink-secondary">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Hapus filter ${label}`}
        className="rounded-full p-1.5 text-ink-muted transition-colors hover:bg-line hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
      >
        <X className="h-4 w-4" />
      </button>
    </span>
  )
}

function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams()
  const resultsRef = useRef(null)

  const [categories, setCategories] = useState([])
  const [allVehicles, setAllVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [rangeDraft, setRangeDraft] = useState(null)

  const q = searchParams.get('q') || ''
  const activeCategory = searchParams.get('category') || ''
  const minRating = normalizeRating(searchParams.get('rating'))
  const onlyAvailable = searchParams.get('available') === '1'
  const sortOrder = searchParams.get('sort') || DEFAULT_SORT
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)
  const minRateParam = searchParams.get('min')
  const maxRateParam = searchParams.get('max')

  const [debouncedQ, setDebouncedQ] = useState(q)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q), 250)
    return () => clearTimeout(timer)
  }, [q])

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)

    Promise.all([getCategories(), getVehicles()])
      .then(([cats, vehicles]) => {
        if (ignore) return
        setCategories(cats)
        setAllVehicles(vehicles)
        setLoading(false)
      })
      .catch((err) => {
        if (ignore) return
        setError(err.message || 'Terjadi kesalahan saat memuat data kendaraan.')
        setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [reloadToken])

  const updateParams = useCallback(
    (updates, { keepPage = false } = {}) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          Object.entries(updates).forEach(([key, value]) => {
            if (
              value === null ||
              value === undefined ||
              value === '' ||
              value === false
            ) {
              next.delete(key)
            } else {
              next.set(key, String(value))
            }
          })
          if (!keepPage) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const rateRange = useMemo(() => {
    if (allVehicles.length === 0) {
      return { min: 0, max: 2000000, step: 10000 }
    }
    const rates = allVehicles.map((vehicle) => Number(vehicle.daily_rate))
    return {
      min: Math.min(...rates),
      max: Math.max(...rates),
      step: 10000,
    }
  }, [allVehicles])

  const minRate = minRateParam !== null ? Number(minRateParam) : null
  const maxRate = maxRateParam !== null ? Number(maxRateParam) : null
  const boundsMin = Math.min(rateRange.min, minRate ?? rateRange.min)
  const boundsMax = Math.max(rateRange.max, maxRate ?? rateRange.max)
  const committedMin = Math.max(boundsMin, Math.min(minRate ?? boundsMin, boundsMax))
  const committedMax = Math.min(boundsMax, Math.max(maxRate ?? boundsMax, committedMin))
  const sliderValues = rangeDraft || [committedMin, committedMax]
  const hasRateFilter = minRate !== null || maxRate !== null

  const categoryCounts = useMemo(() => {
    const counts = {}
    for (const vehicle of allVehicles) {
      const slug = vehicle.category?.slug
      if (slug) counts[slug] = (counts[slug] || 0) + 1
    }
    return counts
  }, [allVehicles])

  const filteredVehicles = useMemo(() => {
    let result = [...allVehicles]
    const term = debouncedQ.trim().toLowerCase()

    if (activeCategory) {
      result = result.filter((vehicle) => vehicle.category?.slug === activeCategory)
    }
    if (term) {
      result = result.filter((vehicle) => {
        const name = vehicle.name?.toLowerCase() || ''
        const plate = vehicle.license_plate?.toLowerCase() || ''
        return name.includes(term) || plate.includes(term)
      })
    }
    if (onlyAvailable) {
      result = result.filter((vehicle) => vehicle.status === 'available')
    }
    if (minRating) {
      const minimum = Number.parseFloat(minRating)
      result = result.filter(
        (vehicle) => (Number(vehicle.average_rating) || 0) >= minimum,
      )
    }
    if (minRate !== null) {
      result = result.filter((vehicle) => Number(vehicle.daily_rate) >= minRate)
    }
    if (maxRate !== null) {
      result = result.filter((vehicle) => Number(vehicle.daily_rate) <= maxRate)
    }

    switch (sortOrder) {
      case 'price_asc':
        result.sort((a, b) => Number(a.daily_rate) - Number(b.daily_rate))
        break
      case 'price_desc':
        result.sort((a, b) => Number(b.daily_rate) - Number(a.daily_rate))
        break
      case 'rating_desc':
        result.sort(
          (a, b) => (Number(b.average_rating) || 0) - (Number(a.average_rating) || 0),
        )
        break
      case 'recommended':
      default:
        break
    }

    return result
  }, [
    allVehicles,
    activeCategory,
    debouncedQ,
    onlyAvailable,
    minRating,
    minRate,
    maxRate,
    sortOrder,
  ])

  const totalFiltered = filteredVehicles.length
  const availableCount = filteredVehicles.filter(
    (vehicle) => vehicle.status === 'available',
  ).length
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const pageStart = (safePage - 1) * PER_PAGE
  const paginatedVehicles = filteredVehicles.slice(pageStart, pageStart + PER_PAGE)

  useEffect(() => {
    if (page !== safePage) {
      updateParams({ page: safePage > 1 ? String(safePage) : null }, { keepPage: true })
    }
  }, [page, safePage, updateParams])

  const activeCategoryObj = categories.find(
    (category) => category.slug === activeCategory,
  )

  const activeChips = useMemo(() => {
    const chips = []
    if (activeCategory) {
      chips.push({
        key: 'category',
        label: shortCategoryName(activeCategoryObj) || activeCategory,
        clear: () => updateParams({ category: null }),
      })
    }
    if (q.trim()) {
      chips.push({
        key: 'q',
        label: `“${q.trim()}”`,
        clear: () => updateParams({ q: null }),
      })
    }
    if (minRating) {
      chips.push({
        key: 'rating',
        label: `Rating ${minRating} ke atas`,
        clear: () => updateParams({ rating: null }),
      })
    }
    if (hasRateFilter) {
      const label =
        minRate !== null && maxRate !== null
          ? `${formatRupiah(minRate)} sampai ${formatRupiah(maxRate)}`
          : minRate !== null
            ? `Min. ${formatRupiah(minRate)}`
            : `Maks. ${formatRupiah(maxRate)}`
      chips.push({
        key: 'rate',
        label,
        clear: () => updateParams({ min: null, max: null }),
      })
    }
    if (onlyAvailable) {
      chips.push({
        key: 'available',
        label: 'Siap sewa',
        clear: () => updateParams({ available: null }),
      })
    }
    return chips
  }, [
    activeCategory,
    activeCategoryObj,
    q,
    minRating,
    hasRateFilter,
    minRate,
    maxRate,
    onlyAvailable,
    updateParams,
  ])

  const resetAll = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true })
    setRangeDraft(null)
  }, [setSearchParams])

  const commitRange = (values) => {
    const [nextMin, nextMax] = values
    updateParams({
      min: nextMin > rateRange.min ? String(nextMin) : null,
      max: nextMax < rateRange.max ? String(nextMax) : null,
    })
    setRangeDraft(null)
  }

  const setRateInput = (key, raw) => {
    const digits = String(raw).replace(/\D/g, '')
    if (digits === '') {
      updateParams({ [key]: null })
      return
    }
    const parsed = Number(digits)
    if (!Number.isFinite(parsed)) return
    const clamped =
      key === 'min'
        ? Math.min(Math.max(parsed, rateRange.min), committedMax)
        : Math.max(Math.min(parsed, rateRange.max), committedMin)
    updateParams({
      [key]: clamped === (key === 'min' ? rateRange.min : rateRange.max) ? null : String(clamped),
    })
  }

  const goToPage = (nextPage) => {
    const target = Math.min(Math.max(1, nextPage), totalPages)
    updateParams({ page: target > 1 ? String(target) : null }, { keepPage: true })
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const toolbarTitle = q.trim()
    ? `Hasil untuk “${q.trim()}”`
    : activeCategory
      ? shortCategoryName(activeCategoryObj) || activeCategory
      : 'Semua Armada'

  const filterPanel = (inSheet = false) => {
    const idPrefix = inSheet ? 'sheet' : 'side'

    return (
    <div className={inSheet ? 'space-y-6' : 'space-y-6'}>
      <div
        className={cn(
          'flex items-center gap-3 border-b border-line pb-4',
          inSheet ? 'justify-end' : 'justify-between',
        )}
      >
        {!inSheet && (
          <span className="text-sm font-bold text-ink">Filter Armada</span>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={resetAll}
          disabled={activeChips.length === 0}
          className="px-2 text-ink-secondary disabled:opacity-100 disabled:text-ink-muted"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Semua
        </Button>
      </div>

      <FilterSection title="Cari Nama" className="border-b border-line pb-5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <Input
            id={`${idPrefix}-search-vehicle-name`}
            type="search"
            value={q}
            onChange={(event) => updateParams({ q: event.target.value || null })}
            placeholder="Cari Avanza, Fortuner..."
            aria-label="Cari nama kendaraan"
            className="pl-9"
          />
        </div>
      </FilterSection>

      <FilterSection title="Kategori Mobil" className="border-b border-line pb-5">
        <RadioGroup
          value={activeCategory || 'all'}
          onValueChange={(value) =>
            updateParams({ category: value === 'all' ? null : value })
          }
          aria-label="Filter kategori kendaraan"
        >
          <CategoryOption
            id={`${idPrefix}-category-all`}
            value="all"
            label="Semua"
            count={allVehicles.length}
          />
          {categories.map((category) => (
            <CategoryOption
              key={category.id}
              id={`${idPrefix}-category-${category.slug}`}
              value={category.slug}
              label={shortCategoryName(category)}
              count={categoryCounts[category.slug] || 0}
            />
          ))}
        </RadioGroup>
      </FilterSection>

      <FilterSection title="Rentang Tarif per Hari" className="border-b border-line pb-5">
        <Slider
          values={sliderValues}
          min={boundsMin}
          max={boundsMax}
          step={rateRange.step}
          onValueChange={setRangeDraft}
          onValueCommit={commitRange}
          className="py-1"
        />

        <p className="min-h-4 text-2xs font-medium text-ink-muted tnum">
          {hasRateFilter
            ? `${formatRupiah(sliderValues[0])} sampai ${formatRupiah(sliderValues[1])}`
            : ''}
        </p>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1" htmlFor={`${idPrefix}-rate-min`}>
            <span className="block text-2xs font-medium uppercase tracking-wide text-ink-muted">
              Minimum
            </span>
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-2xs text-ink-muted">
                Rp
              </span>
              <Input
                id={`${idPrefix}-rate-min`}
                type="text"
                inputMode="numeric"
                value={formatThousands(sliderValues[0])}
                onChange={(event) => setRateInput('min', event.target.value)}
                className="h-9 pl-8 text-xs tnum"
              />
            </div>
          </label>
          <label className="space-y-1" htmlFor={`${idPrefix}-rate-max`}>
            <span className="block text-2xs font-medium uppercase tracking-wide text-ink-muted">
              Maksimum
            </span>
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-2xs text-ink-muted">
                Rp
              </span>
              <Input
                id={`${idPrefix}-rate-max`}
                type="text"
                inputMode="numeric"
                value={formatThousands(sliderValues[1])}
                onChange={(event) => setRateInput('max', event.target.value)}
                className="h-9 pl-8 text-xs tnum"
              />
            </div>
          </label>
        </div>
      </FilterSection>

      <FilterSection title="Rating Armada" className="border-b border-line pb-5">
        <RadioGroup
          value={minRating || 'all'}
          onValueChange={(value) =>
            updateParams({ rating: value === 'all' ? null : value })
          }
          aria-label="Filter rating kendaraan"
        >
          <RatingOption
            id={`${idPrefix}-rating-all`}
            value="all"
            label="Semua rating"
          />
          {RATING_OPTIONS.map((option) => (
            <RatingOption
              key={option.value}
              id={`${idPrefix}-rating-${option.value}`}
              value={option.value}
              label={option.label}
            />
          ))}
        </RadioGroup>
      </FilterSection>

      <FilterSection title="Ketersediaan" className="pb-1">
        <label
          htmlFor={`${idPrefix}-only-available`}
          className="flex min-h-11 cursor-pointer items-center gap-2.5 py-2.5 text-sm text-ink-secondary"
        >
          <Checkbox
            id={`${idPrefix}-only-available`}
            checked={onlyAvailable}
            onCheckedChange={(checked) =>
              updateParams({ available: checked ? '1' : null })
            }
          />
          <span>Tampilkan hanya yang siap sewa</span>
        </label>
      </FilterSection>
    </div>
    )
  }

  return (
    <div className="container-page pb-20">
      <section className="mb-6" data-purpose="mini-hero">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-linear-to-r from-brand-dark via-[#17181c] to-brand-dark px-5 py-5 text-ink sm:px-6 sm:py-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted"
          >
            <Link to="/" className="transition-colors hover:text-ink">
              Beranda
            </Link>
            <span aria-hidden="true" className="text-line-strong">
              /
            </span>
            <span className="font-semibold text-ink">Katalog Armada</span>
          </nav>
          <h1 className="text-h3 font-extrabold tracking-tight text-ink">
            Katalog Armada
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">
            Pilihan armada kendaraan terbaik untuk kenyamanan perjalanan Anda.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12">
        <aside className="hidden md:col-span-4 md:block md:self-stretch xl:col-span-3">
          <div className="md:sticky md:top-[calc(var(--navbar-height)+1rem)] md:max-h-[calc(100dvh-var(--navbar-height)-2rem)] md:overflow-y-auto md:overscroll-contain">
            <Card className="p-5">{filterPanel(false)}</Card>
          </div>
        </aside>

        <div
          className="min-w-0 scroll-mt-24 md:col-span-8 xl:col-span-9"
          ref={resultsRef}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className="line-clamp-2 break-words text-h3 font-extrabold tracking-tight text-ink">
                {toolbarTitle}
              </h2>
              <p className="mt-1 text-sm text-ink-muted tnum">
                {totalFiltered} kendaraan
                {availableCount > 0 ? `, ${availableCount} siap sewa` : ''}
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
              <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="secondary" className="md:hidden">
                    <SlidersHorizontal className="h-4 w-4" />
                    Filter
                    {activeChips.length > 0 && (
                      <span className="ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full border border-line bg-card px-1.5 text-2xs font-semibold text-ink tnum">
                        {activeChips.length}
                      </span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-full p-0 sm:max-w-sm">
                  <div className="border-b border-line p-5 pr-12">
                    <SheetHeader>
                      <SheetTitle>Filter Armada</SheetTitle>
                      <SheetDescription>
                        Saring kendaraan sesuai kategori, tarif, dan ketersediaan.
                      </SheetDescription>
                    </SheetHeader>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5">{filterPanel(true)}</div>
                  <div className="border-t border-line p-5">
                    <Button
                      className="w-full"
                      onClick={() => setSheetOpen(false)}
                    >
                      Tampilkan {totalFiltered} kendaraan
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>

              <div className="flex w-full items-center gap-2 sm:w-auto">
                <span className="shrink-0 text-xs font-semibold text-ink-muted">
                  Urutkan:
                </span>
                <Select value={sortOrder} onValueChange={(value) => updateParams({ sort: value === DEFAULT_SORT ? null : value })}>
                  <SelectTrigger
                    aria-label="Urutkan kendaraan"
                    className="w-full min-w-0 sm:w-64"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <FilterChip
                  key={chip.key}
                  label={chip.label}
                  onRemove={chip.clear}
                />
              ))}
            </div>
          )}

          <div className="mt-5">
            {error ? (
              <Card className="p-5">
                <ErrorBanner
                  message={error}
                  onRetry={() => setReloadToken((token) => token + 1)}
                  className="mb-0"
                />
              </Card>
            ) : loading ? (
              <SkeletonCardGrid count={PER_PAGE} />
            ) : totalFiltered === 0 ? (
              <Card>
                <EmptyState
                  icon={SearchX}
                  title="Tidak ada kendaraan yang cocok"
                  description="Coba ubah kata pencarian, kategori, atau tarif. Filter yang terlalu sempit bisa mengosongkan hasil."
                  action={
                    <Button variant="secondary" onClick={resetAll}>
                      Reset filter
                    </Button>
                  }
                />
              </Card>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                  {paginatedVehicles.map((vehicle) => (
                    <VehicleCard key={vehicle.id} vehicle={vehicle} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs font-medium text-ink-muted tnum">
                      Menampilkan {pageStart + 1}–{Math.min(pageStart + PER_PAGE, totalFiltered)} dari {totalFiltered} kendaraan
                    </p>
                    <nav
                      className="flex items-center justify-center gap-1.5 sm:justify-end"
                      aria-label="Pagination"
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => goToPage(safePage - 1)}
                        disabled={safePage <= 1}
                        aria-label="Halaman sebelumnya"
                        className="disabled:opacity-100 disabled:text-ink-muted"
                      >
                        Sebelumnya
                      </Button>
                      <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
                        {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                          (pageNumber) => (
                            <Button
                              key={pageNumber}
                              variant={pageNumber === safePage ? 'default' : 'ghost'}
                              size="icon"
                              onClick={() => goToPage(pageNumber)}
                              aria-label={`Halaman ${pageNumber}`}
                              aria-current={pageNumber === safePage ? 'page' : undefined}
                              className="h-11 w-11"
                            >
                              {pageNumber}
                            </Button>
                          ),
                        )}
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => goToPage(safePage + 1)}
                        disabled={safePage >= totalPages}
                        aria-label="Halaman berikutnya"
                        className="disabled:opacity-100 disabled:text-ink-muted"
                      >
                        Berikutnya
                      </Button>
                    </nav>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Catalog
