import { useState, useEffect } from 'react'

const getSlug = (name) => {
  if (!name) return '';
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

const getCategoryFolder = (vehicle) => {
  if (!vehicle) return null;
  const catId = vehicle.category_id || vehicle.category?.id;
  if (catId === 1) return 'MPV';
  if (catId === 2) return 'SUV';
  if (catId === 3) return 'Minibus';
  if (catId === 4) return 'Sedan';
  if (catId === 5) return 'Luxury Car';
  if (catId === 6) return 'Hybrid & EV';

  const catName = vehicle.category_name || vehicle.category?.name || '';
  const catSlug = vehicle.category?.slug || '';

  if (catSlug === 'mpv' || catName.includes('MPV')) return 'MPV';
  if (catSlug === 'suv' || catName.includes('SUV')) return 'SUV';
  if (catSlug === 'minibus' || catName.includes('Minibus')) return 'Minibus';
  if (catSlug === 'sedan' || catName.includes('Sedan')) return 'Sedan';
  if (catSlug === 'luxury-car' || catName.includes('Luxury')) return 'Luxury Car';
  if (catSlug === 'hybrid-ev' || catName.includes('Hybrid')) return 'Hybrid & EV';

  return null;
}

const getSlugAliases = (vehicleSlug) => {
  if (vehicleSlug === 'toyota-innova-reborn') {
    return ['toyota-innova-reborn', 'kijang-innova-reborn'];
  }
  return [vehicleSlug];
}

const getCategoryRepresentative = (categoryFolder, categorySlug) => {
  if (categoryFolder === 'MPV' || categorySlug === 'mpv') return '/images/vehicles/MPV/toyota-all-new-avanza.png';
  if (categoryFolder === 'SUV' || categorySlug === 'suv') return '/images/vehicles/SUV/toyota-fortuner-vrz.png';
  if (categoryFolder === 'Minibus' || categorySlug === 'minibus') return '/images/vehicles/Minibus/hiace-commuter.png';
  if (categoryFolder === 'Sedan' || categorySlug === 'sedan') return '/images/vehicles/Sedan/honda-civic-rs.png';
  if (categoryFolder === 'Luxury Car' || categorySlug === 'luxury-car') return '/images/vehicles/Luxury Car/mercedes-benz-e-class.png';
  if (categoryFolder === 'Hybrid & EV' || categorySlug === 'hybrid-ev') return '/images/vehicles/Hybrid & EV/toyota-prius.png';
  return '/images/vehicles/MPV/toyota-all-new-avanza.png';
}

export default function VehicleImage({ vehicle, className = "" }) {
  const [currentStage, setCurrentStage] = useState(0);

  useEffect(() => {
    if (vehicle) {
      setCurrentStage(0);
    }
  }, [vehicle?.id, vehicle?.name]);

  if (!vehicle) {
    return (
      <div className={`flex flex-col items-center justify-center text-gray-500 bg-zinc-800 ${className}`}>
        <svg className="w-10 h-10 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  const rawSlug = getSlug(vehicle.name || '');
  const slugs = getSlugAliases(rawSlug);
  const categoryFolder = getCategoryFolder(vehicle);
  const categorySlug = vehicle.category?.slug || '';

  const sources = [];

  // 1. Direct image_url if provided by backend
  if (vehicle.image_url) {
    sources.push(vehicle.image_url);
  }

  // 2. Search inside category folder (e.g., /images/vehicles/MPV/toyota-all-new-avanza.png)
  if (categoryFolder && slugs.length > 0) {
    slugs.forEach(s => {
      sources.push(`/images/vehicles/${categoryFolder}/${s}.png`);
      sources.push(`/images/vehicles/${categoryFolder}/${s}.jpg`);
      sources.push(`/images/vehicles/${categoryFolder}/${s}.svg`);
    });
  }

  // 3. Search root vehicles folder (e.g., /images/vehicles/toyota-avanza.svg)
  if (slugs.length > 0) {
    slugs.forEach(s => {
      sources.push(`/images/vehicles/${s}.svg`);
      sources.push(`/images/vehicles/${s}.png`);
    });
  }

  // 4. Fallback to representative category image
  const representative = getCategoryRepresentative(categoryFolder, categorySlug);
  if (representative) {
    sources.push(representative);
  }

  const uniqueSources = Array.from(new Set(sources.filter(Boolean)));

  const handleError = () => {
    if (currentStage < uniqueSources.length - 1) {
      setCurrentStage(prev => prev + 1);
    }
  };

  if (currentStage >= uniqueSources.length || uniqueSources.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center text-gray-500 bg-zinc-800 ${className}`}>
        <svg className="w-10 h-10 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  return (
    <img 
      src={uniqueSources[currentStage]} 
      alt={vehicle.name || 'Kendaraan'} 
      className={className}
      loading="lazy"
      decoding="async"
      onError={handleError}
    />
  );
}

