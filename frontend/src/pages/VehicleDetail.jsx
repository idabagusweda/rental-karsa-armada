import { useEffect, useState, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getVehicleById, getBookedDates, getCategories } from '../api/vehicleService'
import { formatRupiah } from '../utils/format'
import StarRating from '../components/ui/star-rating'
import { Button } from '../components/ui/button'
import DateRangePicker from '../components/DateRangePicker'
import BookingSummary from '../components/BookingSummary'
import VehicleImage from '../components/VehicleImage'
import SkeletonDetail from '../components/SkeletonDetail'
import { getAddons } from '../api/addonService'
import QuantitySelector from '../components/QuantitySelector'
import { hitungTotal } from '../utils/pricing'
import { getStatusEntry } from '../lib/status-dictionary'

function VehicleDetail() {
  const { id } = useParams()
  
  const [vehicle, setVehicle] = useState(null)
  const [categories, setCategories] = useState([])
  const [bookedDates, setBookedDates] = useState([])
  const [reviews, setReviews] = useState([])
  const [addons, setAddons] = useState([])
  const [addonsLoading, setAddonsLoading] = useState(true)
  const [addonsError, setAddonsError] = useState(null)
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [dates, setDates] = useState({ start: null, end: null })
  const [selectedAddonQuantities, setSelectedAddonQuantities] = useState({})

  useEffect(() => {
    setSelectedAddonQuantities({})
    let ignore = false
    setLoading(true)
    setError(null)
    
    Promise.all([
      getVehicleById(id),
      getCategories(),
      getBookedDates(id).catch(() => []),
    ])
      .then(([vehicleData, catData, bookedData]) => {
        if (!ignore) {
          setVehicle(vehicleData)
          setCategories(catData)
          setBookedDates(bookedData)
          // reviews sudah ter-embed dalam vehicleData.reviews dari GET /api/vehicles/{id}
          setReviews(Array.isArray(vehicleData.reviews) ? vehicleData.reviews : [])
          setLoading(false)
        }
      })
      .catch(err => {
        if (!ignore) {
          setError(err.message || 'Kendaraan tidak ditemukan.')
          setLoading(false)
        }
      })

    return () => { ignore = true }
  }, [id])

  useEffect(() => {
    let ignore = false
    setAddonsLoading(true)
    getAddons()
      .then(data => {
        if (!ignore) setAddons(Array.isArray(data) ? data : [])
      })
      .catch(err => {
        if (!ignore) setAddonsError(err.response?.data?.message || 'Katalog add-on gagal dimuat.')
      })
      .finally(() => {
        if (!ignore) setAddonsLoading(false)
      })

    return () => { ignore = true }
  }, [])

  const pricing = useMemo(() => {
    if (!vehicle) return hitungTotal({})
    // Guard: tunggu katalog add-on selesai dimuat sebelum menghitung
    // agar addon cost tidak 0 di render awal (Fix #8)
    if (addonsLoading) return hitungTotal({ dailyRate: vehicle.daily_rate, start: dates.start, end: dates.end })
    return hitungTotal({
      dailyRate: vehicle.daily_rate,
      start: dates.start,
      end: dates.end,
      selectedAddonQuantities,
      addonsList: addons,
    })
  }, [vehicle, dates, selectedAddonQuantities, addons, addonsLoading])

  if (loading) {
    return <SkeletonDetail />
  }

  if (error) {
    return (
      <div className="container-page py-20 text-center" role="alert" aria-live="assertive">
        <div className="w-16 h-16 rounded-2xl bg-red-950/50 border border-red-800/60 flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Terjadi Kesalahan</h2>
        <p className="text-zinc-400 font-medium mb-8 max-w-md mx-auto">{error}</p>
        <Link 
          to="/vehicles"
          className="inline-block bg-white hover:bg-zinc-200 text-black font-semibold py-3 px-8 rounded-xl transition-colors shadow-sm"
        >
          Kembali ke Katalog
        </Link>
      </div>
    )
  }

  if (!vehicle) return null

  const isAvailable = vehicle.status === 'available'
  const categoryDesc = categories.find(c => c.id === vehicle.category_id)?.description || 'Kendaraan siap disewa.'
  const currentStatus = getStatusEntry('vehicle', vehicle.status)
  const StatusIcon = currentStatus?.icon
  const unavailableLabel = currentStatus?.customerLabel || 'Belum tersedia'

  const changeAddonQuantity = (addonId, quantity) => {
    setSelectedAddonQuantities(previous => ({
      ...previous,
      [addonId]: Math.max(0, Math.min(100, Math.floor(Number(quantity) || 0))),
    }))
  }

  return (
    <div className="container-page pb-20 pt-8">
      {/* Breadcrumb */}
      <nav className="mb-4" aria-label="Breadcrumb">
        <ol className="flex min-w-0 items-center gap-2 text-sm font-semibold text-gray-400">
          <li><Link to="/vehicles" className="hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-white rounded">Armada</Link></li>
          <li aria-hidden="true">/</li>
          <li className="min-w-0 truncate text-white" aria-current="page">{vehicle.name}</li>
        </ol>
      </nav>

      <div className="mb-8 lg:mb-10">
        <h1 className="mb-3 text-h1 font-extrabold tracking-tight text-white">
          Pesan {vehicle.name}
        </h1>
        <p className="text-gray-400 font-medium">
          Pilih tanggal sewa dan layanan tambahan, lalu tambahkan ke keranjang.
        </p>
      </div>

      <div className="flex flex-col items-start gap-8 md:flex-row lg:gap-10">
        {/* Left Column */}
        <div className="flex w-full flex-col gap-8 md:w-2/3">
          
          {/* Card 1: Vehicle Info */}
          <div className="bg-zinc-900 rounded-3xl p-6 md:p-8 border border-zinc-800 shadow-sm">
            <div className="bg-zinc-800 rounded-2xl w-full aspect-16/10 relative overflow-hidden mb-8">
              <VehicleImage vehicle={vehicle} className="absolute inset-0 w-full h-full object-contain p-4" />
            </div>

            <div className="flex flex-col items-start justify-between gap-8 lg:flex-row">
              <div className="flex-1">
                <h2 className="mb-4 text-h2 font-extrabold text-white">{vehicle.name}</h2>
                <div className="flex flex-wrap items-center gap-3 mb-8">
                  <span className="text-sm font-bold px-3 py-1 bg-zinc-800 text-gray-300 rounded-full">
                    {vehicle.category_name || vehicle.category?.name || 'Kendaraan'}
                  </span>
                  
                  {vehicle.license_plate && (
                    <div className="inline-flex rounded-md overflow-hidden border border-zinc-700">
                      <div className="bg-gray-900 text-white px-2 py-1 font-bold text-xs flex items-center justify-center">ID</div>
                      <div className="bg-zinc-800 text-white px-3 py-1 font-extrabold text-sm tracking-widest uppercase">{vehicle.license_plate}</div>
                    </div>
                  )}

                </div>

                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Tentang kendaraan ini</h3>
                  <p className="text-gray-400 leading-relaxed font-medium mb-4">{categoryDesc}</p>
                  
                  <div className="flex flex-wrap items-center gap-3">
                    <StarRating rating={vehicle.average_rating || 0} />
                    <span className="text-sm font-bold text-gray-300">
                      {vehicle.average_rating ? vehicle.average_rating : '0.0'}
                    </span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-sm font-medium text-gray-400">
                      {vehicle.reviews_count ? `${vehicle.reviews_count} ulasan` : 'Belum ada ulasan'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="w-full md:w-auto bg-zinc-800 text-white border border-zinc-700 p-6 rounded-2xl flex flex-col items-center md:items-start shrink-0">
                <span className="text-sm font-semibold opacity-90 mb-1">Harga per hari</span>
                <div className="text-2xl font-extrabold">{formatRupiah(vehicle.daily_rate)}</div>
              </div>
            </div>
          </div>

          {/* Card 2: Booking Details */}
          <div className="bg-zinc-900 rounded-3xl p-6 md:p-8 border border-zinc-800 shadow-sm">
            <h2 className="text-2xl font-extrabold text-white mb-1">Detail Pemesanan</h2>
            <p className="text-gray-500 font-medium mb-8">
              {isAvailable ? 'Pilih rentang tanggal sewa' : 'Informasi ketersediaan unit'}
            </p>

            {!isAvailable ? (
              <div className="flex items-start gap-3 rounded-2xl border border-line bg-raised p-6">
                {StatusIcon && (
                  <StatusIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
                )}
                <div>
                  <p className="font-semibold text-ink">{unavailableLabel}</p>
                  <p className="mt-1 text-sm font-medium text-ink-muted">
                    Unit ini belum dapat dipesan saat ini. Pilih unit lain atau kembali lagi nanti.
                  </p>
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link to="/vehicles">Kembali ke Katalog</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-10">
                  <DateRangePicker 
                    bookedRanges={bookedDates}
                    value={dates}
                    onChange={setDates}
                  />
                </div>

                <div className="mb-10">
                  <h3 className="text-lg font-bold text-white mb-1">Add-on tersedia</h3>
                  <p className="text-sm text-gray-400 mb-4">Pilih layanan tambahan dan atur jumlah untuk kendaraan ini.</p>

                  {addonsLoading ? (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-800/60 p-4 text-sm text-gray-400">Memuat katalog add-on...</div>
                  ) : addonsError ? (
                    <div role="alert" className="rounded-2xl border border-zinc-700 bg-zinc-800 p-4 text-sm text-zinc-300">{addonsError}</div>
                  ) : addons.length === 0 ? (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-800/60 p-4 text-sm text-gray-400">Belum ada add-on aktif.</div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {addons.map(addon => {
                        const quantity = Number(selectedAddonQuantities[addon.id] || 0)
                        const durationFactor = addon.price_type === 'per_day' ? pricing.totalDays : 1
                        const lineTotal = Number(addon.price) * quantity * durationFactor
                        return (
                          <div key={addon.id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border transition-colors ${quantity > 0 ? 'border-white bg-zinc-800' : 'border-zinc-700 bg-zinc-900'}`}>
                            <div className="min-w-0">
                              <p className="font-semibold text-white">{addon.name}</p>
                              {addon.description && <p className="text-xs text-gray-400 mt-1">{addon.description}</p>}
                              <p className="text-sm font-bold text-white mt-2">
                                {formatRupiah(addon.price)} <span className="text-xs text-gray-400 font-medium">{addon.price_type === 'per_day' ? '/ hari / unit' : '/ sekali sewa / unit'}</span>
                              </p>
                              {quantity > 0 && pricing.totalDays > 0 && (
                                <p className="text-xs text-gray-300 mt-1">Subtotal: {formatRupiah(lineTotal)}</p>
                              )}
                            </div>
                            <QuantitySelector
                              quantity={quantity}
                              onChange={nextQuantity => changeAddonQuantity(addon.id, nextQuantity)}
                              label={addon.name}
                            />
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="bg-zinc-800 border border-zinc-700 p-5 rounded-2xl">
                  <ul className="flex flex-col gap-2 text-sm font-medium text-zinc-400 list-disc list-inside">
                    <li>Jumlah hari dihitung dari selisih tanggal mulai dan selesai.</li>
                    <li>Pengembalian terlambat dikenai denda per hari keterlambatan.</li>
                    <li>DP diverifikasi admin sebelum pesanan disetujui.</li>
                  </ul>
                </div>
              </>
            )}
          </div>

          {/* Card 3: Reviews */}
          <div className="bg-zinc-900 rounded-3xl p-6 md:p-8 border border-zinc-800 shadow-sm">
            <h2 className="text-2xl font-extrabold text-white mb-6">Ulasan penyewa</h2>
            
            {reviews.length === 0 ? (
              <p className="text-gray-400 font-medium bg-zinc-800 p-6 rounded-2xl text-center">Belum ada ulasan untuk kendaraan ini.</p>
            ) : (
              <>
                <div className="flex items-center gap-4 mb-8 bg-zinc-800 p-6 rounded-2xl">
                  <div className="text-4xl font-extrabold text-white">{vehicle.average_rating || '5.0'}</div>
                  <div className="flex flex-col gap-1">
                    <StarRating rating={vehicle.average_rating || 5} />
                    <span className="text-sm font-medium text-gray-400">dari {vehicle.reviews_count || reviews.length} ulasan</span>
                  </div>
                </div>

                <div className="flex flex-col gap-6">
                  {reviews.map(review => (
                    <div key={review.id} className="pb-6 border-b border-zinc-800 last:border-0 last:pb-0">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center font-bold text-gray-300">
                          {(review.user?.name || review.user_name || 'U').charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-white">{review.user?.name || review.user_name || 'Pengguna'}</div>
                          <div className="text-xs text-gray-400">
                            {review.created_at ? new Date(review.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long' }) : (review.date || 'September 2026')}
                          </div>
                        </div>
                      </div>
                      <div className="mb-2"><StarRating rating={review.rating} /></div>
                      <p className="text-gray-400 font-medium leading-relaxed">{review.comment}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Summary */}
        <div className="w-full self-start md:sticky md:top-[calc(var(--navbar-height)+1rem)] md:w-1/3">
          <BookingSummary 
            vehicle={vehicle}
            pricing={pricing}
            dates={dates}
            isAvailable={isAvailable}
          />
        </div>
      </div>
    </div>
  )
}

export default VehicleDetail
