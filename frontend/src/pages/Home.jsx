import { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCategories, getVehicles } from '../api/vehicleService'
import VehicleCard from '../components/VehicleCard'
import HeroSlider from '../components/HeroSlider'
import RentalSteps from '../components/RentalSteps'
import ReviewsSection from '../components/ReviewsSection'
import VehicleImage from '../components/VehicleImage'


function Home() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)

  const [searchCategory, setSearchCategory] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
  const [showVehicleDropdown, setShowVehicleDropdown] = useState(false)
  const categoryRef = useRef(null)
  const vehicleRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (categoryRef.current && !categoryRef.current.contains(event.target)) {
        setShowCategoryDropdown(false)
      }
      if (vehicleRef.current && !vehicleRef.current.contains(event.target)) {
        setShowVehicleDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    let ignore = false
    Promise.all([getCategories(), getVehicles()])
      .then(([cats, vehs]) => {
        if (!ignore) {
          setCategories(cats)
          setVehicles(vehs)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!ignore) setLoading(false)
      })
    return () => { ignore = true }
  }, [])

  const vehicleSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return []
    const query = searchQuery.toLowerCase()
    return vehicles
      .filter(v => v.name.toLowerCase().includes(query))
      .slice(0, 5)
  }, [searchQuery, vehicles])

  // 4 kendaraan tersedia dengan rating tertinggi
  const featuredVehicles = useMemo(() => {
    return [...vehicles]
      .filter(v => v.status === 'available' && (v.average_rating || 0) > 0)
      .sort((a, b) => (b.average_rating || 0) - (a.average_rating || 0))
      .slice(0, 4)
  }, [vehicles])

  // Ambil kendaraan pertama per kategori untuk gambar representative
  const categoryVehicles = useMemo(() => {
    const map = {}
    for (const cat of categories) {
      const matched = vehicles.find(v => v.category_id === cat.id || v.category?.id === cat.id || v.category?.slug === cat.slug)
      map[cat.id] = matched || { id: `cat-${cat.id}`, name: cat.name, category_id: cat.id, category: cat }
    }
    return map
  }, [categories, vehicles])

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchCategory) params.set('category', searchCategory)
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    navigate(`/vehicles?${params.toString()}`)
  }

  return (
    <div className="bg-black">
      {/* 1. Hero Section */}
      <section className="relative flex w-full min-h-[clamp(26rem,38vh+16rem,44rem)] flex-col justify-end text-white lg:min-h-svh lg:max-h-[clamp(44rem,90vh,56rem)]" data-purpose="hero-banner">
        
        {/* Full-bleed background: slider + overlays */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <HeroSlider />
          {/* Vignette & Overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.5)_100%)] pointer-events-none"></div>
          <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent pointer-events-none"></div>
        </div>

        {/* Text and Widget Container */}
        <div className="container-page relative z-10 flex flex-1 flex-col justify-end pb-[clamp(3rem,6vh,6rem)] pt-[clamp(6rem,12vh,9rem)]">
          {/* Hero Text */}
          <div className="flex flex-col justify-end px-0 py-4 md:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              <div className="lg:col-span-8">
                <h1 className="text-display font-extrabold tracking-tight text-white">
                  Rental Kendaraan<br/>Terpercaya
                </h1>
              </div>
              <div className="lg:col-span-4 pb-2">
                <p className="text-lead max-w-[46ch] font-normal text-gray-200">
                  Sewa kendaraan impian Anda dengan mudah. Proses praktis, ulasan terverifikasi, dan dukungan penuh di seluruh Indonesia.
                </p>
              </div>
            </div>
          </div>

          {/* Floating Booking Widget */}
          <div className="relative z-20 mt-6 px-0 md:px-8 lg:mt-8" data-purpose="booking-widget">
            <form onSubmit={handleSearch} className="bg-zinc-900 rounded-2xl md:rounded-3xl shadow-xl border border-zinc-800 p-2 lg:p-2.5 flex flex-col lg:flex-row items-center gap-2 max-w-4xl">
              
              {/* Kategori Field */}
              <div className="relative h-15 w-full lg:flex-1" ref={categoryRef}>
                <div 
                  className="px-5 hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer h-full flex flex-col justify-center"
                  onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                >
                  <label className="block text-2xs font-semibold tracking-wide uppercase text-gray-400 mb-0.5 cursor-pointer">Kategori</label>
                  <div className="font-semibold text-white text-sm truncate flex items-center justify-between">
                    <span>{searchCategory ? categories.find(c => c.slug === searchCategory)?.name : 'Semua kategori'}</span>
                    <svg className={`w-4 h-4 text-gray-400 transition-transform ${showCategoryDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>

                {/* Dropdown Panel */}
                {showCategoryDropdown && (
                  <div className="absolute top-full left-0 mt-2 w-full bg-zinc-900 rounded-xl shadow-lg border border-zinc-800 py-2 z-50">
                    <button type="button" onClick={() => { setSearchCategory(''); setShowCategoryDropdown(false) }} className={`w-full px-5 py-3 text-left text-sm transition-colors ${searchCategory === '' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white font-medium'}`}>Semua kategori</button>
                    {categories.map(cat => (
                      <button key={cat.id} type="button" onClick={() => { setSearchCategory(cat.slug); setShowCategoryDropdown(false) }} className={`w-full px-5 py-3 text-left text-sm transition-colors ${searchCategory === cat.slug ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white font-medium'}`}>{cat.name}</button>
                    ))}
                  </div>
                )}
              </div>

              {/* Divider */}
              <div className="hidden lg:block w-px h-10 bg-zinc-700 shrink-0"></div>

              {/* Nama Kendaraan Field */}
              <div className="relative w-full lg:flex-[1.5] h-15" ref={vehicleRef}>
                <div className="px-5 hover:bg-zinc-800 rounded-xl transition-colors cursor-text h-full flex flex-col justify-center">
                  <label htmlFor="hero-search" className="block text-2xs font-semibold tracking-wide uppercase text-gray-400 mb-0.5 cursor-text">Nama Kendaraan</label>
                  <input 
                    id="hero-search"
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setShowVehicleDropdown(true) }}
                    onFocus={() => setShowVehicleDropdown(true)}
                    placeholder="Cari Avanza, Fortuner..." 
                    className="w-full p-0 border-none font-semibold text-white text-sm focus:ring-0 truncate bg-transparent outline-none placeholder:text-gray-500"
                    autoComplete="off"
                  />
                </div>

                {/* Autocomplete Panel */}
                {showVehicleDropdown && searchQuery.trim() !== '' && (
                  <div className="absolute top-full left-0 z-50 mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 shadow-lg">
                    {vehicleSuggestions.length > 0 ? (
                      vehicleSuggestions.map(v => (
                        <button 
                          key={v.id} 
                          type="button" 
                          onClick={() => { setSearchQuery(v.name); setShowVehicleDropdown(false) }} 
                          className="w-full text-left px-5 py-3 hover:bg-zinc-800 transition-colors flex flex-col"
                        >
                          <span className="font-semibold text-white text-sm">{v.name}</span>
                          <span className="text-xs text-gray-400 mt-0.5">{v.category?.name || v.category_name} &middot; {v.transmission === 'automatic' ? 'Automatic' : 'Manual'}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-5 py-4 text-sm text-gray-400">Kendaraan tidak ditemukan</div>
                    )}
                  </div>
                )}
              </div>

              {/* Search Button */}
              <div className="w-full lg:w-auto mt-1 lg:mt-0 lg:ml-2">
                <button type="submit" className="w-full lg:w-auto px-8 py-3.5 bg-white hover:bg-zinc-200 text-black font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 h-full shrink-0 shadow-sm">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-4.35-4.35m1.85-5.65a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                  </svg>
                  <span>Cari Kendaraan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 2. Kategori Kendaraan */}
      <section className="container-page bg-black py-[clamp(3rem,7vw,5rem)]" data-purpose="car-category">
        <div className="mb-10 mt-4 text-center">
          <h2 className="text-h2 font-extrabold tracking-tight text-white">Kategori Kendaraan</h2>
        </div>
        {/* Responsive Layout: Horizontal scroll on mobile, 3x2 grid on desktop */}
        <div className="-mx-[var(--container-gutter)] flex snap-x snap-mandatory gap-5 px-[var(--container-gutter)] overflow-x-auto overscroll-x-contain scroll-px-[var(--container-gutter)] pb-6 [-ms-overflow-style:none] [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-x-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
          {loading ? (
            [...Array(6)].map((_, i) => (
              <div key={i} className="h-[clamp(18rem,22vw,24rem)] w-[min(17.5rem,calc(100vw-3rem))] shrink-0 animate-pulse snap-start rounded-3xl bg-zinc-800 md:w-auto"></div>
            ))
          ) : (
            categories.map(cat => (
              <Link 
                key={cat.id}
                to={`/vehicles?category=${cat.slug}`}
                className="group relative flex h-[clamp(18rem,22vw,24rem)] w-[min(17.5rem,calc(100vw-3rem))] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 p-[clamp(1.25rem,2vw,2rem)] shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:border-zinc-600 hover:shadow-2xl md:w-auto"
              >
                {/* Ambient glow behind car */}
                <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl group-hover:bg-white/10 transition-colors duration-500 pointer-events-none"></div>

                {/* Top header */}
                <div className="relative z-10">
                  <h3 className="text-xl sm:text-2xl font-bold text-white leading-tight mt-3 drop-shadow-md">
                    {cat.name}
                  </h3>
                </div>

                {/* Center: Vehicle Image */}
                <div className="relative z-10 my-auto flex h-[clamp(8rem,14vw,12rem)] w-full items-center justify-center p-2">
                  {categoryVehicles[cat.id] && (
                    <VehicleImage 
                      vehicle={categoryVehicles[cat.id]} 
                      className="max-h-full max-w-full w-auto h-auto object-contain group-hover:scale-110 transition-transform duration-500 drop-shadow-[0_15px_15px_rgba(0,0,0,0.6)]" 
                    />
                  )}
                </div>

                {/* Bottom action */}
                <div className="relative z-10 flex items-center justify-between pt-3 border-t border-zinc-800">
                  <span className="text-xs font-semibold text-zinc-400 group-hover:text-white transition-colors">
                    Jelajahi Armada
                  </span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white shadow-md backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:bg-white group-hover:text-black">
                    <svg className="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
                    </svg>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>
      
      
      {/* 3. Armada Terpopuler
      <section className="py-16 bg-[#FAFAFC]" data-purpose="trend-vehicles">
        <div className="container-page">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-h2 font-extrabold tracking-tight text-white">Armada Terpopuler</h2>
            </div>
            <Link to="/vehicles" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-black text-sm font-semibold hover:bg-zinc-200 shadow-sm transition-colors shadow-sm">
              <span>Jelajahi Armada</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
              </svg>
            </Link>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              [...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse bg-white border border-gray-200 h-[400px] rounded-3xl"></div>
              ))
            ) : (
              featuredVehicles.map(v => (
                <VehicleCard key={v.id} vehicle={v} />
              ))
            )}
          </div>
        </div>
      </section>
      */}

      {/* 5. Booking Steps Section */}
      <RentalSteps />

      {/* Reviews Section */}
      <ReviewsSection />
    </div>
  )
}

export default Home
