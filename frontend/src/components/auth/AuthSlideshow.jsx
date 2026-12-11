import React, { useState, useEffect, useCallback } from 'react';

const images = [
  '/images/hero/hero-1.png',
  '/images/hero/hero-2.png',
  '/images/hero/hero-3.png',
  '/images/hero/hero-4.png'
];

export default function AuthSlideshow({ currentIndex, onIndexChange, prefersReducedMotion }) {
  return (
    <div className="absolute inset-0 z-0 bg-black overflow-hidden">
      {images.map((src, idx) => {
        const isActive = idx === currentIndex || (prefersReducedMotion && idx === 0);
        return (
          <img 
            key={idx}
            src={src}
            alt={isActive ? `Slideshow armada ${idx + 1}` : ''}
            aria-hidden={!isActive}
            loading={idx === 0 ? 'eager' : 'lazy'}
            fetchPriority={idx === 0 ? 'high' : 'auto'}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-800 ease-in-out ${
              isActive ? 'opacity-90 z-10' : 'opacity-0 z-0'
            }`}
          />
        );
      })}
      
      {/* Overlay gradient untuk teks agar terbaca */}
      <div className="absolute inset-0 bg-linear-to-b from-black/50 via-black/30 to-black/90 z-20"></div>
    </div>
  );
}
