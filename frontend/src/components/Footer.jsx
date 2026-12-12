import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getCategories } from '../api/vehicleService'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const [categories, setCategories] = useState([
    { name: 'MPV', slug: 'mpv' },
    { name: 'SUV', slug: 'suv' },
    { name: 'City Car', slug: 'city-car' },
    { name: 'Sepeda Motor', slug: 'sepeda-motor' }
  ])

  useEffect(() => {
    getCategories()
      .then(cats => {
        if (Array.isArray(cats) && cats.length > 0) {
          setCategories(cats)
        }
      })
      .catch(() => {})
  }, [])

  const socialLinks = [
    { name: 'Facebook', icon: 'M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z', href: 'https://facebook.com' },
    { name: 'Instagram', icon: 'M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37zm1.5-4.87h.01M7.5 2h9a5.5 5.5 0 015.5 5.5v9a5.5 5.5 0 01-5.5 5.5h-9A5.5 5.5 0 012 16.5v-9A5.5 5.5 0 017.5 2z', href: 'https://instagram.com' },
    { name: 'Twitter', icon: 'M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z', href: 'https://twitter.com' },
    { name: 'WhatsApp', icon: 'M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z', href: 'https://wa.me/6281234567890' }
  ]

  return (
    <footer className="mt-auto bg-zinc-900 border-t border-zinc-800">
      <div className="container-page py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* About / Brand */}
          <div>
            <Link 
              to="/" 
              className="inline-flex items-center mb-4 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-zinc-900 rounded" 
              aria-label="Rental Karsa - Beranda"
            >
              <img
                src="/images/logo/rental-karsa-logo.png"
                alt="Rental Karsa Logo"
                width="1732"
                height="576"
                className="h-14 w-auto sm:h-16"
              />
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              Layanan rental kendaraan terpercaya dengan armada lengkap dan harga transparan. Pengalaman menyewa yang mudah dan aman.
            </p>
            
            {/* Social Icons */}
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-zinc-800 hover:bg-white text-zinc-400 hover:text-black flex items-center justify-center transition-colors"
                  aria-label={social.name}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d={social.icon} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Customer / Layanan */}
          <div>
            <h3 className="font-bold text-white mb-5 text-base">Layanan Pelanggan</h3>
            <ul className="flex flex-col gap-3">
              <li>
                <Link 
                  to="/vehicles" 
                  className="text-sm font-medium text-gray-400 hover:text-white transition-colors inline-block"
                >
                  Katalog Armada
                </Link>
              </li>
              <li>
                <Link 
                  to="/#cara-booking" 
                  className="text-sm font-medium text-gray-400 hover:text-white transition-colors inline-block"
                >
                  Cara Booking
                </Link>
              </li>
              <li>
                <Link 
                  to="/#review" 
                  className="text-sm font-medium text-gray-400 hover:text-white transition-colors inline-block"
                >
                  Testimoni
                </Link>
              </li>
              <li>
                <Link 
                  to="/rentals" 
                  className="text-sm font-medium text-gray-400 hover:text-white transition-colors inline-block"
                >
                  Riwayat Sewa
                </Link>
              </li>
            </ul>
          </div>

          {/* Kategori */}
          <div>
            <h3 className="font-bold text-white mb-5 text-base">Kategori Kendaraan</h3>
            <ul className="flex flex-col gap-3">
              {categories.map((cat) => (
                <li key={cat.slug || cat.id}>
                  <Link 
                    to={`/vehicles?category=${cat.slug}`} 
                    className="text-sm font-medium text-gray-400 hover:text-white transition-colors inline-block"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold text-white mb-5 text-base">Hubungi Kami</h3>
            <ul className="flex flex-col gap-3">
              <li className="flex items-start gap-2">
                <svg className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <a 
                  href="mailto:info@rentalkarsa.com" 
                  className="inline-flex min-h-11 items-center text-sm font-medium text-gray-400 transition-colors hover:text-white"
                >
                  info@rentalkarsa.com
                </a>
              </li>
              <li className="flex items-start gap-2">
                <svg className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <a 
                  href="tel:+6281234567890" 
                  className="inline-flex min-h-11 items-center text-sm font-medium text-gray-400 transition-colors hover:text-white"
                >
                  +62 812-3456-7890
                </a>
              </li>
              <li className="flex items-start gap-2">
                <svg className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm font-medium text-gray-400">
                  Setiap hari, 08.00 - 20.00 WITA
                </span>
              </li>
              <li className="flex items-start gap-2">
                <svg className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="text-sm font-medium text-gray-400">
                  Denpasar, Bali, Indonesia
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 pt-8 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-400 text-center sm:text-left">
            &copy; {currentYear} Rental Karsa. Seluruh hak cipta dilindungi.
          </p>
          <div className="flex items-center gap-6 text-sm">
            <a href="#" className="text-gray-400 hover:text-white transition-colors">
              Syarat & Ketentuan
            </a>
            <a href="#" className="text-gray-400 hover:text-white transition-colors">
              Kebijakan Privasi
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
