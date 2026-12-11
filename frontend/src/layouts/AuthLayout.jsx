import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, Link } from 'react-router-dom';
import AuthSlideshow from '../components/auth/AuthSlideshow';

export default function AuthLayout() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % 4);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;

    let interval;
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        interval = setInterval(nextSlide, 5000);
      } else {
        clearInterval(interval);
      }
    };

    if (document.visibilityState === 'visible') {
      interval = setInterval(nextSlide, 5000);
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [nextSlide, prefersReducedMotion]);

  const handleIndicatorClick = (index) => {
    setCurrentIndex(index);
  };

  return (
    <div className="min-h-dvh lg:h-svh w-full flex flex-col lg:flex-row font-sans bg-zinc-950 text-white antialiased selection:bg-white selection:text-black">
      
      {/* KIRI: Panel Slideshow (lg: 55%, h-full) atau BANNER (mobile/tablet) */}
      <section className="relative w-full lg:w-[55%] h-56 lg:h-full flex flex-col justify-between p-6 sm:p-10 text-white overflow-hidden shrink-0">
        <AuthSlideshow 
          currentIndex={currentIndex} 
          prefersReducedMotion={prefersReducedMotion} 
        />
        
        {/* Top Navigation Header (Back button) - Selalu tampil */}
        <header className="relative z-30 flex items-center justify-start">
          <Link className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-900/80 backdrop-blur-md border border-zinc-700 text-xs sm:text-sm font-medium text-white hover:bg-zinc-800 transition-all shadow-sm group" to="/">
            <svg className="w-4 h-4 transform group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M10 19l-7-7m0 0l7-7m-7 7h18" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
            </svg>
            <span>Kembali ke Beranda</span>
          </Link>
        </header>
        
        {/* Bottom Hero Content (Judul, Deskripsi, Indikator) - Sembunyi di mobile/tablet, tampil di lg */}
        <div className="relative z-30 mt-auto pt-10 hidden lg:block">
          <div className="max-w-md space-y-3">
            <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Jelajahi Setiap Rute, Nikmati Kendaraan Impian.
            </h2>
            <p className="text-sm xl:text-base text-zinc-400 font-normal leading-relaxed">
              Pengalaman sewa mobil premium, SUV, dan armada keluarga dengan jaminan kondisi prima untuk kelancaran mobilitas Anda.
            </p>
          </div>
          
          {/* Slide Indicators */}
          {!prefersReducedMotion && (
            <div aria-label="Indikator slide galeri" className="flex items-center gap-2.5 mt-8">
              {[0, 1, 2, 3].map((idx) => (
                <button 
                  key={idx}
                  aria-label={`Tampilkan foto ke-${idx + 1}`}
                  aria-current={currentIndex === idx ? "true" : "false"}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    currentIndex === idx ? 'w-10 bg-white' : 'w-6 bg-white/40 hover:bg-white/70'
                  }`} 
                  onClick={() => handleIndicatorClick(idx)}
                  type="button"
                ></button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* KANAN: Panel Form (overflow-y-auto, full width di mobile, sisa ruang di lg) */}
      <section className="flex-1 bg-zinc-900 overflow-y-auto w-full lg:w-[45%] flex flex-col relative z-20">
        {/* Logo Rental Karsa di pojok kanan atas area login/daftar */}
        <div className="w-full flex justify-end p-6 sm:p-8 lg:p-10 shrink-0">
          <Link aria-label="Beranda Rental Karsa" className="group inline-block" to="/">
            <img 
              src="/images/logo/rental-karsa-logo.png" 
              alt="Rental Karsa Logo" 
              className="h-12 sm:h-14 lg:h-16 w-auto transition-transform group-hover:scale-105"
            />
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center min-h-min p-6 sm:p-12 lg:p-16 pt-0 sm:pt-0 lg:pt-0">
          {/* Container wrapper untuk membatasi lebar form ke ~480px */}
          <div className="w-full max-w-120 mx-auto py-4">
            <Outlet />
          </div>
        </div>
      </section>
      
    </div>
  );
}
