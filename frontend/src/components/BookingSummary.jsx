import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatRupiah } from '../utils/format';
import { formatTanggal } from '../utils/dates';

export default function BookingSummary({ vehicle, pricing, dates, isAvailable }) {
  const { addItem, hasOverlap, count } = useCart();
  const [errorMsg, setErrorMsg] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const isComplete = dates?.start && dates?.end && isAvailable;

  const handleAddToCart = () => {
    if (!isComplete) return;
    
    if (hasOverlap(vehicle.id, dates.start, dates.end)) {
      setErrorMsg("Kendaraan ini sudah ada di keranjang pada tanggal yang bertumpuk.");
      return;
    }

    const item = {
      vehicle_id: vehicle.id,
      name: vehicle.name,
      image_url: vehicle.image_url,
      category_id: vehicle.category_id || vehicle.category?.id,
      category_name: vehicle.category_name || vehicle.category?.name,
      category: vehicle.category,
      daily_rate: Number(vehicle.daily_rate),
      start_date: dates.start,
      end_date: dates.end,
      total_days: pricing.totalDays,
      addons: pricing.addonsDetail,
      rental_subtotal: pricing.subtotal,
      addons_cost: pricing.addonsCost,
      subtotal: pricing.grandTotal
    };

    addItem(item);
    setErrorMsg(null);
    setIsSuccess(true);
  };

  if (isSuccess) {
    return (
      <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-700 shadow-xl sticky top-28">
        <div className="w-12 h-12 bg-zinc-800 text-white border border-zinc-700 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-center text-white mb-2">Ditambahkan ke keranjang</h3>
        <p className="text-center text-gray-400 font-medium mb-6">Keranjang berisi {count} unit</p>
        
        <div className="flex flex-col gap-3">
          <Link 
            to="/cart" 
            className="w-full text-center py-3 bg-white hover:bg-zinc-200 text-black rounded-xl font-semibold transition-colors shadow-sm"
          >
            Lihat Keranjang Saya
          </Link>
          <Link 
            to="/vehicles" 
            onClick={() => setIsSuccess(false)}
            className="w-full text-center py-3 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 rounded-xl font-semibold transition-colors"
          >
            Cari Armada Lain
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800 shadow-sm sticky top-28">
      <h3 className="text-xl font-bold text-white tracking-tight mb-6">Ringkasan Pemesanan</h3>
      
      {/* Periode Sewa */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-sm font-semibold text-gray-400">Periode Sewa</span>
          <span className="px-2 py-0.5 bg-zinc-800 text-white border border-zinc-700 text-xs font-bold rounded-md">
            {pricing.totalDays} hari
          </span>
        </div>
        {dates?.start && dates?.end ? (
          <div className="font-medium text-white">
            {formatTanggal(dates.start)} <span className="text-gray-400 mx-1">sampai</span> {formatTanggal(dates.end)}
          </div>
        ) : (
          <div className="font-medium text-gray-500 italic">Belum dipilih</div>
        )}
      </div>

      <div className="flex flex-col gap-3 text-sm mb-6">
        <div className="flex justify-between items-center text-gray-400 font-medium">
          <span>Harga per hari</span>
          <span className="text-white font-semibold">{formatRupiah(vehicle.daily_rate)}</span>
        </div>
        <div className="flex justify-between items-center text-gray-400 font-medium">
          <span>Subtotal sewa</span>
          <span className="text-white font-semibold">{formatRupiah(pricing.subtotal)}</span>
        </div>
        
        {pricing.addonsDetail.map((addon, idx) => (
          <div key={idx} className="flex justify-between items-center text-gray-400 font-medium">
            <span>{addon.addon_name} × {addon.quantity}</span>
            <span className="text-white font-semibold">{formatRupiah(addon.price)}</span>
          </div>
        ))}
      </div>

      <div className="border-t border-dashed border-zinc-700 pt-5 mb-5">
        <div className="flex justify-between items-end mb-2">
          <span className="text-base font-bold text-white">TOTAL</span>
          <span className="text-2xl font-extrabold text-white">{formatRupiah(pricing.grandTotal)}</span>
        </div>
        <div className="flex justify-between items-center text-sm font-bold text-gray-400">
          <span>Estimasi DP (30%)</span>
          <span className="text-gray-300">{formatRupiah(pricing.dp)}</span>
        </div>
        <p className="text-xs text-gray-500 mt-3 font-medium">DP dibayar setelah checkout dan diverifikasi admin.</p>
      </div>

      {errorMsg && (
        <div role="alert" className="mb-4 p-3 rounded-xl bg-zinc-900 border border-zinc-600 text-zinc-300 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {!isComplete && isAvailable && (
        <div className="mb-3 text-center text-xs font-semibold text-gray-400 bg-zinc-800 py-2 rounded-lg">
          Pilih tanggal mulai dan selesai untuk melanjutkan.
        </div>
      )}

      <button
        type="button"
        onClick={handleAddToCart}
        disabled={!isComplete}
        className={`w-full py-3.5 rounded-xl font-bold text-center transition-colors ${
          isComplete 
            ? 'bg-white hover:bg-zinc-200 text-black font-semibold shadow-sm'
            : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700'
        }`}
      >
        Tambah ke Keranjang
      </button>
    </div>
  );
}
