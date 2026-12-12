import React, { useState, useEffect, useCallback } from 'react';

const images = [
  { png: '/images/hero/hero-1.png', jpg: '/images/hero/hero-1.jpg' },
  { png: '/images/hero/hero-2.png', jpg: '/images/hero/hero-2.jpg' },
  { png: '/images/hero/hero-3.png', jpg: '/images/hero/hero-3.jpg' },
  { png: '/images/hero/hero-4.png', jpg: '/images/hero/hero-4.jpg' },
];

export default function AuthSlideshow({ currentIndex, onIndexChange, prefersReducedMotion }) {
  return (
    <div className="absolute inset-0 z-0 bg-black overflow-hidden">
      {images.map(({ png, jpg }, idx) => {
        const isActive = idx === currentIndex || (prefersReducedMotion && idx === 0);
        return (
          <picture
            key={idx}
            className={`absolute inset-0 transition-opacity duration-800 ease-in-out ${
              isActive ? 'z-10 opacity-90' : 'z-0 opacity-0'
            }`}
          >
            <source type="image/jpeg" srcSet={jpg} />
            <img
              src={png}
              width="1120"
              height="600"
              alt={isActive ? `Slideshow armada ${idx + 1}` : ''}
              aria-hidden={!isActive}
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'auto'}
              className="absolute inset-0 h-full w-full object-cover object-[center_70%]"
            />
          </picture>
        );
      })}
      
      {/* Overlay gradient untuk teks agar terbaca */}
      <div className="absolute inset-0 bg-linear-to-b from-black/50 via-black/30 to-black/90 z-20"></div>
    </div>
  );
}
