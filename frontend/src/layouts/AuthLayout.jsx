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
    <div className="flex min-h-dvh w-full flex-col bg-zinc-950 font-sans text-white antialiased selection:bg-white selection:text-black lg:flex-row">
      
      {/* KIRI: Panel Slideshow (lg: 55%, h-full) atau BANNER (mobile/tablet) */}
      <section className="relative flex h-40 w-full shrink-0 flex-col justify-between overflow-hidden p-6 text-white sm:h-48 sm:p-10 lg:sticky lg:top-0 lg:h-svh lg:w-[52%] xl:w-[55%]">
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
                  className={`h-1.5 rounded-full transition-all duration-300 after:absolute after:-inset-y-3 after:inset-x-0 after:content-[''] ${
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
      <section className="relative z-20 flex w-full flex-1 flex-col bg-zinc-900 lg:w-[48%] xl:w-[45%]">
        {/* Logo Rental Karsa di pojok kanan atas area login/daftar */}
        <div className="w-full flex justify-end p-6 sm:p-8 lg:p-10 shrink-0">
          <Link aria-label="Beranda Rental Karsa" className="group inline-block" to="/">
            <img 
              src="/images/logo/rental-karsa-logo.png" 
              alt="Rental Karsa Logo" 
              className="h-10 w-auto transition-transform group-hover:scale-105 sm:h-14 lg:h-16"
            />
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center min-h-min scroll-pb-10 p-6 pt-0 sm:p-12 sm:pt-0 lg:p-10 lg:pt-0 xl:p-16 xl:pt-0">
          {/* Container wrapper untuk membatasi lebar form ke ~480px */}
          <div className="mx-auto w-full max-w-120 py-4 pb-10">
            <Outlet />
          </div>
        </div>
      </section>
      
    </div>
  );
}
