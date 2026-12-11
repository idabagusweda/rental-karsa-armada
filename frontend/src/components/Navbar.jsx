import React, { useState, useEffect, useRef } from 'react'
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
      className="bg-white/95 dark:bg-black/95 w-full border-b border-gray-100 dark:border-zinc-800 sticky top-0 z-50 backdrop-blur-md"
      style={{ minHeight: 'var(--navbar-height)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-4 sm:py-5">
          <nav className="flex items-center justify-between">
            {/* Brand Logo */}
            <Link 
              to="/" 
              className="flex items-center shrink-0 group" 
              aria-label="Beranda Rental Karsa"
            >
              <img 
                src="/images/logo/rental-karsa-logo.png" 
                alt="Rental Karsa Logo" 
                className="h-11 sm:h-12 md:h-14 w-auto transition-transform group-hover:scale-105"
              />
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center space-x-8">
              <Link 
                to="/" 
                className={`transition-colors font-medium text-sm ${
                  location.pathname === '/' && !activeSection
                    ? 'text-black dark:text-white font-bold' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                }`}
              >
                Beranda
              </Link>
              <NavLink 
                to="/vehicles" 
                className={({ isActive }) => 
                  `transition-colors font-medium text-sm ${
                    isActive 
                      ? 'text-black dark:text-white font-bold' 
                      : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                  }`
                }
              >
                Armada
              </NavLink>
              <Link 
                to="/#cara-booking" 
                className={`transition-colors font-medium text-sm ${
                  location.pathname === '/' && activeSection === 'cara-booking'
                    ? 'text-black dark:text-white font-bold' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                }`}
              >
                Cara Booking
              </Link>
              <Link 
                to="/#review" 
                className={`transition-colors font-medium text-sm ${
                  location.pathname === '/' && activeSection === 'review'
                    ? 'text-black dark:text-white font-bold' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                }`}
              >
                Review
              </Link>
            </div>

            {/* Actions: Search, Cart, Sign In / Profile */}
            <div className="flex items-center space-x-3 sm:space-x-5">
              {/* Search Pill (Desktop) */}
              <form 
                onSubmit={handleSearch} 
                className={[
                  "hidden lg:flex items-center bg-gray-100 dark:bg-zinc-800 rounded-full px-3.5 py-1.5 w-44 xl:w-52 border border-transparent",
                  "focus-within:border-gray-800 dark:focus-within:border-white transition-all"
                ].join(" ")}
              >
                <svg className="w-4 h-4 text-gray-400 mr-2 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M21 21l-4.35-4.35m1.85-5.65a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                </svg>
                <input 
                  type="text" 
                  placeholder="Cari kendaraan..." 
                  className={[
                    "bg-transparent text-xs w-full focus:outline-none border-none p-0 text-gray-800 dark:text-gray-200",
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
                className="relative p-2 rounded-lg text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
                </svg>
                {cartItemsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 bg-white text-black text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-black px-1">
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
                    className="w-10 h-10 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center hover:opacity-90 transition-opacity font-bold text-sm shadow-sm"
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </button>
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-gray-100 dark:border-zinc-800 py-2 z-50 animate-fadeIn">
                      <div className="px-4 py-3 border-b border-gray-100 dark:border-zinc-800">
                        <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">{user.email}</p>
                        {user.role === 'admin' && (
                          <span className="inline-block mt-2 px-2 py-0.5 bg-black/10 dark:bg-white/10 text-black dark:text-white text-[10px] font-bold rounded">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <div className="py-1">
                        {user.role === 'admin' && (
                          <Link 
                            to="/admin" 
                            onClick={() => setShowUserMenu(false)} 
                            className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors font-medium"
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
                          className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors font-medium"
                        >
                          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          Riwayat Sewa
                        </Link>
                      </div>
                      <div className="border-t border-gray-100 dark:border-zinc-800 pt-1">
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
                    className="bg-black dark:bg-white text-white dark:text-black px-5 sm:px-6 py-2 sm:py-2.5 rounded-md hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors font-semibold text-sm shadow-sm inline-flex items-center gap-2"
                  >
                    <span>Sign In</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              )}

              {/* Mobile Menu Toggle Button */}
              <button 
                className="md:hidden p-2 rounded-lg text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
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

      {/* Mobile Slide Drawer */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-40 animate-fadeIn"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          
          {/* Drawer Panel */}
          <div className="fixed top-0 right-0 bottom-0 w-70 bg-white dark:bg-zinc-900 shadow-2xl z-50 animate-slideInRight overflow-y-auto">
            <div className="p-6">
              {/* Close Button */}
              <div className="flex items-center justify-between mb-6">
                <span className="text-lg font-bold text-gray-900 dark:text-white">Menu</span>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-600 dark:text-gray-400 transition-colors"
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
                      "w-full h-10 pl-9 pr-4 border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-white rounded-xl text-sm",
                      "focus:outline-none focus:border-gray-800 dark:focus:border-white"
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
                      ? 'bg-black/5 dark:bg-white/10 text-black dark:text-white font-bold' 
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800'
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
                        ? 'bg-black/5 dark:bg-white/10 text-black dark:text-white font-bold' 
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800'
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
                      ? 'bg-black/5 dark:bg-white/10 text-black dark:text-white font-bold' 
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  Cara Booking
                </Link>
                <Link 
                  to="/#review" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className={`block px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                    location.pathname === '/' && activeSection === 'review'
                      ? 'bg-black/5 dark:bg-white/10 text-black dark:text-white font-bold' 
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  Review
                </Link>
              </nav>

              {/* User Section / Auth */}
              {user ? (
                <div className="pt-6 border-t border-gray-100 dark:border-zinc-800">
                  <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 dark:bg-zinc-800 rounded-xl mb-3">
                    <div className="w-10 h-10 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm shrink-0">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                    </div>
                  </div>
                  {user.role === 'admin' && (
                    <Link 
                      to="/admin" 
                      onClick={() => setIsMobileMenuOpen(false)} 
                      className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors mb-1"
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
                    className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors mb-1"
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
                <div className="pt-6 border-t border-gray-100 dark:border-zinc-800 flex flex-col gap-2">
                  <Link 
                    to="/login" 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    className="flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors shadow-sm"
                  >
                    <span>Sign In</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                  <Link 
                    to="/register" 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    className="block text-center py-3 rounded-xl font-semibold text-sm border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    Daftar Akun
                  </Link>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  )
}

export default Navbar
