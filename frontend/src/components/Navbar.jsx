import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import NotificationDropdown from './NotificationDropdown'

const ArrowRightIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
  </svg>
)

const CheckIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
)

export { ArrowRightIcon, CheckIcon }

function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [activeSection, setActiveSection] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const { user, logout } = useAuth()
  const { items } = useCart()
  const userMenuRef = useRef(null)

  const cartItemsCount = items.reduce((sum, item) => sum + (item.quantity || 1), 0)

  // Track active section on landing page
  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('')
      return
    }

    const handleScroll = () => {
      const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60
      const caraBookingEl = document.getElementById('cara-booking')
      const reviewEl = document.getElementById('review')
      const threshold = 220

      if (reviewEl) {
        const rect = reviewEl.getBoundingClientRect()
        if ((rect.top <= threshold && rect.bottom > 80) || isAtBottom) {
          setActiveSection('review')
          return
        }
      }

      if (caraBookingEl) {
        const rect = caraBookingEl.getBoundingClientRect()
        if (rect.top <= threshold && rect.bottom > 80) {
          setActiveSection('cara-booking')
          return
        }
      }

      setActiveSection('')
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()

    return () => window.removeEventListener('scroll', handleScroll)
  }, [location.pathname])

  // Sync with hash on navigation
  useEffect(() => {
    if (location.pathname === '/' && location.hash) {
      const cleanHash = location.hash.replace('#', '')
      if (cleanHash === 'cara-booking' || cleanHash === 'review') {
        setActiveSection(cleanHash)
      }
    }
  }, [location.pathname, location.hash])

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false)
    setShowUserMenu(false)
  }, [location.pathname])

  // Satu sumber pencarian dengan halaman Katalog: parameter URL `q`.
  useEffect(() => {
    if (location.pathname === '/vehicles') {
      setSearchQuery(new URLSearchParams(location.search).get('q') || '')
    } else {
      setSearchQuery('')
    }
  }, [location.pathname, location.search])

  // Close user menu on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false)
      }
    }
    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showUserMenu])

  // Close mobile menu on ESC
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false)
      }
    }
    if (isMobileMenuOpen) {
      document.addEventListener('keydown', handleEsc)
      document.body.style.overflow = 'hidden'
      return () => {
        document.removeEventListener('keydown', handleEsc)
        document.body.style.overflow = ''
      }
    }
  }, [isMobileMenuOpen])

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/vehicles?q=${encodeURIComponent(searchQuery.trim())}`)
      if (location.pathname !== '/vehicles') setSearchQuery('')
    }
  }

  // Saat berada di Katalog, ketikan navbar langsung memperbarui URL agar
  // kolom pencarian sidebar ikut berubah (dan sebaliknya).
  const handleSearchChange = (value) => {
    setSearchQuery(value)
    if (location.pathname !== '/vehicles') return

    const params = new URLSearchParams(location.search)
    if (value.trim()) {
      params.set('q', value)
    } else {
      params.delete('q')
    }
    params.delete('page')
    navigate(
      { pathname: '/vehicles', search: params.toString() },
      { replace: true },
    )
  }

  const handleLogout = () => {
    setShowUserMenu(false)
    logout()
    navigate('/')
  }

  return (
    <header
      className="sticky top-0 z-50 w-full border-b border-line bg-black/95 backdrop-blur-md"
      style={{ minHeight: 'var(--navbar-height)' }}
    >
      <div className="container-page">
        <div className="py-4 sm:py-5">
          <nav className="flex items-center justify-between">
            {/* Brand Logo */}
            <Link
              to="/"
              className="flex min-w-0 items-center shrink-0 group"
              aria-label="Beranda Rental Karsa"
            >
              <img
                src="/images/logo/rental-karsa-logo.png"
                alt="Rental Karsa Logo"
                width="1732"
                height="576"
                className="h-8 w-auto transition-transform group-hover:scale-105 sm:h-11 md:h-14"
              />
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center space-x-8">
              <Link 
                to="/" 
                className={`transition-colors font-medium text-sm ${
                  location.pathname === '/' && !activeSection
                    ? 'text-white font-bold' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Beranda
              </Link>
              <NavLink 
                to="/vehicles" 
                className={({ isActive }) => 
                  `transition-colors font-medium text-sm ${
                    isActive 
                      ? 'text-white font-bold' 
                      : 'text-gray-400 hover:text-white'
                  }`
                }
              >
                Armada
              </NavLink>
              <Link 
                to="/#cara-booking" 
                className={`transition-colors font-medium text-sm ${
                  location.pathname === '/' && activeSection === 'cara-booking'
                    ? 'text-white font-bold' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Cara Booking
              </Link>
              <Link 
                to="/#review" 
                className={`transition-colors font-medium text-sm ${
                  location.pathname === '/' && activeSection === 'review'
                    ? 'text-white font-bold' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Review
              </Link>
            </div>

            {/* Actions: Search, Cart, Sign In / Profile */}
            <div className="flex items-center space-x-1.5 sm:space-x-3 lg:space-x-5">
              {/* Search Pill (Desktop) */}
              <form 
                onSubmit={handleSearch} 
                className={[
                  "hidden items-center rounded-full border border-transparent bg-zinc-800 px-3.5 py-1.5 w-44 xl:w-52 lg:flex",
                  "transition-all focus-within:border-white"
                ].join(" ")}
              >
                <svg className="w-4 h-4 text-gray-400 mr-2 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M21 21l-4.35-4.35m1.85-5.65a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                </svg>
                <input 
                  type="text" 
                  placeholder="Cari kendaraan..." 
                  className={[
                    "w-full border-none bg-transparent p-0 text-xs text-gray-200 focus:outline-none",
                    "placeholder:text-gray-400"
                  ].join(' ')}
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                />
              </form>

              {/* Cart Icon */}
              <Link 
                to="/cart" 
                aria-label={`Keranjang${cartItemsCount > 0 ? ` - ${cartItemsCount} item` : ''}`}
                className="relative rounded-lg p-2.5 text-gray-300 transition-colors hover:bg-zinc-800 hover:text-white"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
                </svg>
                {cartItemsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 bg-white text-black text-3xs font-bold flex items-center justify-center rounded-full border-2 border-black px-1">
                    {cartItemsCount > 99 ? '99+' : cartItemsCount}
                  </span>
                )}
              </Link>

              {/* Notification Dropdown (Auth users only) */}
              {user && <NotificationDropdown />}

              {/* User Profile / Sign In Button */}
              {user ? (
                <div className="relative" ref={userMenuRef}>
                  <button 
                    aria-label="Profil Pengguna" 
                    aria-expanded={showUserMenu}
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-black shadow-sm transition-opacity hover:opacity-90"
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </button>
                  {showUserMenu && (
                    <div className="absolute right-0 z-50 mt-2 w-[min(14rem,calc(100vw-2rem))] rounded-2xl border border-line bg-card py-2 shadow-xl animate-fadeIn">
                      <div className="border-b border-line px-4 py-3">
                        <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                        <p className="mt-0.5 truncate text-xs text-ink-muted">{user.email}</p>
                        {user.role === 'admin' && (
                          <span className="mt-2 inline-block rounded bg-white/10 px-2 py-0.5 text-3xs font-bold text-white">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <div className="py-1">
                        {user.role === 'admin' && (
                          <Link 
                            to="/admin" 
                            onClick={() => setShowUserMenu(false)} 
                            className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
                          >
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                            Dashboard Admin
                          </Link>
                        )}
                        <Link 
                          to="/rentals" 
                          onClick={() => setShowUserMenu(false)} 
                          className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
                        >
                          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          Riwayat Sewa
                        </Link>
                      </div>
                      <div className="border-t border-line pt-1">
                        <button 
                          onClick={handleLogout}
                          className="flex items-center gap-3 w-full text-left px-4 py-3 text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors font-medium"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          Keluar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden sm:flex items-center space-x-3">
                  <Link 
                    to="/login" 
                    className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2 text-sm font-semibold text-black shadow-sm transition-colors hover:bg-gray-200 sm:px-6 sm:py-2.5"
                  >
                    <span>Sign In</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              )}

              {/* Mobile Menu Toggle Button */}
              <button 
                className="rounded-lg p-2.5 text-gray-300 transition-colors hover:bg-zinc-800 hover:text-white md:hidden"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle menu"
                aria-expanded={isMobileMenuOpen}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isMobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </nav>
        </div>
      </div>

      {/* Mobile Slide Drawer — dipindah ke document.body lewat portal.
          Header memakai backdrop-blur, dan elemen ber-backdrop-filter menjadi
          containing block baru untuk position:fixed; tanpa portal, drawer
          terkurung setinggi header sehingga isinya terpotong. */}
      {isMobileMenuOpen && createPortal(
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-[60] bg-gray-900/50 backdrop-blur-sm animate-fadeIn"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          
          {/* Drawer Panel */}
          <div className="fixed top-0 right-0 bottom-0 z-[70] w-[min(20rem,calc(100vw-3rem))] overflow-y-auto bg-card shadow-2xl animate-slideInRight">
            <div className="p-6">
              {/* Close Button */}
              <div className="flex items-center justify-between mb-6">
                <span className="text-lg font-bold text-ink">Menu</span>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-raised hover:text-ink"
                  aria-label="Tutup menu"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                  </svg>
                </button>
              </div>

              {/* Search (Mobile) */}
              <form onSubmit={handleSearch} className="mb-6">
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35m1.85-5.65a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                  </svg>
                  <input 
                    type="text" 
                    placeholder="Cari kendaraan..." 
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className={[
                      "w-full h-10 rounded-xl border border-line bg-raised pl-9 pr-4 text-sm text-ink",
                      "focus:border-white focus:outline-none"
                    ].join(' ')}
                  />
                </div>
              </form>

              {/* Navigation Links */}
              <nav className="flex flex-col gap-1 mb-6" aria-label="Mobile Navigation">
                <Link 
                  to="/" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className={`block px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                    location.pathname === '/' && !activeSection
                      ? 'bg-white/10 text-white font-bold' 
                      : 'text-ink-secondary hover:bg-raised hover:text-ink'
                  }`}
                >
                  Beranda
                </Link>
                <NavLink 
                  to="/vehicles" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className={({ isActive }) => 
                    `block px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                      isActive 
                        ? 'bg-white/10 text-white font-bold' 
                        : 'text-ink-secondary hover:bg-raised hover:text-ink'
                    }`
                  }
                >
                  Armada
                </NavLink>
                <Link 
                  to="/#cara-booking" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className={`block px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                    location.pathname === '/' && activeSection === 'cara-booking'
                      ? 'bg-white/10 text-white font-bold' 
                      : 'text-ink-secondary hover:bg-raised hover:text-ink'
                  }`}
                >
                  Cara Booking
                </Link>
                <Link 
                  to="/#review" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className={`block px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                    location.pathname === '/' && activeSection === 'review'
                      ? 'bg-white/10 text-white font-bold' 
                      : 'text-ink-secondary hover:bg-raised hover:text-ink'
                  }`}
                >
                  Review
                </Link>
              </nav>

              {/* User Section / Auth */}
              {user ? (
                <div className="border-t border-line pt-6">
                  <div className="mb-3 flex items-center gap-3 rounded-xl bg-raised px-4 py-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-black">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-ink-muted">{user.email}</p>
                    </div>
                  </div>
                  {user.role === 'admin' && (
                    <Link 
                      to="/admin" 
                      onClick={() => setIsMobileMenuOpen(false)} 
                      className="mb-1 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
                    >
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      Dashboard Admin
                    </Link>
                  )}
                  <Link 
                    to="/rentals" 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    className="mb-1 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
                  >
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Riwayat Sewa
                  </Link>
                  <button 
                    onClick={handleLogout} 
                    className="flex items-center gap-3 w-full px-4 py-3 rounded-xl font-medium text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors mt-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Keluar
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 border-t border-line pt-6">
                  <Link 
                    to="/login" 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    className="flex items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-semibold text-black shadow-sm transition-colors hover:bg-gray-200"
                  >
                    <span>Sign In</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                  <Link 
                    to="/register" 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    className="block rounded-xl border border-line py-3 text-center text-sm font-semibold text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
                  >
                    Daftar Akun
                  </Link>
                </div>
              )}
            </div>
          </div>
        </>,
        document.body,
      )}
    </header>
  )
}

export default Navbar
