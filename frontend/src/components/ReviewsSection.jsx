import { useEffect, useState } from 'react'
import client from '../api/client'
import StarRating from './ui/star-rating'

// Arah pergerakan kartu. Ubah ke 'left' jika ingin kartu bergerak dari kanan ke kiri.
const DIRECTION = 'left'

function formatCategory(categoryName) {
  if (!categoryName) return '-'
  const match = categoryName.match(/\(([^)]+)\)/)
  return match ? match[1] : categoryName
}

function ReviewsSection() {
  const [reviews, setReviews] = useState([])

  useEffect(() => {
    client.get('/api/reviews')
      .then(res => {
        const data = res.data?.data ?? res.data ?? []
        setReviews(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        setReviews([])
      })
  }, [])

  const getInitial = (name) => {
    return name && name.trim() ? name.trim().charAt(0).toUpperCase() : 'U'
  }

  const formatDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  }

  // Butuh minimal 1 review untuk render section
  if (reviews.length === 0) return null

  const totalDuration = reviews.length * 7 // durasi marquee
  const allReviews = [...reviews, ...reviews]

  return (
    <section
      id="review"
      aria-labelledby="review-title"
      className="scroll-mt-28 relative overflow-hidden bg-zinc-950 py-[clamp(3rem,7vw,5rem)]"
    >
      <div className="container-page relative z-10 mb-10 text-center">
        <h2 id="review-title" className="text-h2 font-extrabold tracking-tight text-white">
          Apa Kata Penyewa Kami
        </h2>
      </div>

      <div
        className="relative w-full overflow-hidden pt-4 pb-6"
        role="region"
        aria-label="Ulasan penyewa"
        style={{
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
          maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)'
        }}
      >
        <div
          className="flex items-stretch w-max motion-reduce:overflow-x-auto motion-reduce:w-full motion-reduce:pb-4"
          style={{
            animation: `marquee-${DIRECTION} ${totalDuration}s linear infinite`,
          }}
        >
          {allReviews.map((review, index) => {
            const isDuplicate = index >= reviews.length

            return (
              <div
                key={`${review.id}-${index}`}
                className={`flex w-[min(22rem,calc(100vw-3rem))] shrink-0 pr-6 ${isDuplicate ? 'motion-reduce:hidden' : ''}`}
                aria-hidden={isDuplicate ? 'true' : 'false'}
              >
                <figure
                  className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-2xl p-6 flex flex-col justify-between transition-colors shadow-sm w-full"
                  tabIndex={isDuplicate ? -1 : 0}
                >
                  <div>
                    {/* Header: Profil avatar + Nama & Badge */}
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-white text-black font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                          {getInitial(review.user?.name)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-white leading-tight truncate">
                            {review.user?.name ?? 'Penyewa'}
                          </h4>
                          <p className="text-xs text-zinc-400 mt-0.5 truncate">
                            Sewa {review.vehicle?.name ?? 'Kendaraan'}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 px-2.5 py-1 bg-zinc-800 border border-zinc-700/80 rounded-full text-2xs font-medium text-zinc-300 whitespace-nowrap">
                        {formatCategory(review.vehicle?.category_name)}
                      </span>
                    </div>

                    {/* Penilaian Bintang */}
                    <div className="mb-3">
                      <StarRating rating={review.rating} />
                    </div>

                    {/* Komentar Ulasan */}
                    <p className="text-sm text-zinc-300 leading-relaxed font-normal line-clamp-4">
                      {review.comment}
                    </p>
                  </div>

                  {/* Footer Tanggal */}
                  <div className="border-t border-zinc-800/80 pt-3 mt-4 flex items-center justify-between">
                    <span className="text-xs text-zinc-500 font-medium">
                      {formatDate(review.created_at)}
                    </span>
                    <span className="text-2xs text-zinc-400 font-medium flex items-center gap-1">
                      <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      Terverifikasi
                    </span>
                  </div>
                </figure>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default ReviewsSection
