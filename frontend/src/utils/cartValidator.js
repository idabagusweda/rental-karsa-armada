/**
 * Poin 5: Validasi ulang cart items dengan data fresh dari backend
 * Mengecek: 404 (dihapus), status not available, harga berubah
 */

import client from '../api/client';

/**
 * Revalidasi satu item cart dengan data fresh dari API
 * @param {Object} item - Item cart dengan vehicle_id, start_date, end_date, dll
 * @returns {Promise<{valid: boolean, fresh?: Object, error?: string, errorType?: string}>}
 */
export async function revalidateCartItem(item) {
  try {
    const res = await client.get(`/api/vehicles/${item.vehicle_id}`);
    const vehicle = res.data?.data || res.data;

    // Cek status available
    if (vehicle.status !== 'available') {
      return {
        valid: false,
        error: `${vehicle.name} sedang dalam ${vehicle.status === 'maintenance' ? 'perawatan' : 'status ' + vehicle.status}`,
        errorType: 'unavailable',
        fresh: vehicle
      };
    }

    // Cek harga berubah (tolerance 0 rupiah - exact match)
    const originalRate = item.daily_rate || (item.subtotal / (item.total_days || 1));
    if (Math.abs(vehicle.daily_rate - originalRate) > 0.01) {
      return {
        valid: false,
        error: `Harga ${vehicle.name} berubah dari ${formatRupiah(originalRate)} menjadi ${formatRupiah(vehicle.daily_rate)}/hari`,
        errorType: 'price_changed',
        fresh: vehicle
      };
    }

    // Valid, return fresh data untuk update
    return {
      valid: true,
      fresh: vehicle
    };

  } catch (err) {
    // 404 atau error lain
    if (err.response?.status === 404) {
      return {
        valid: false,
        error: `${item.name || 'Kendaraan'} tidak ditemukan (mungkin sudah dihapus)`,
        errorType: 'not_found'
      };
    }
    return {
      valid: false,
      error: `Gagal memvalidasi ${item.name || 'kendaraan'}: ${err.message}`,
      errorType: 'network'
    };
  }
}

/**
 * Revalidasi semua items di cart
 * @param {Array} items - Array cart items
 * @returns {Promise<{valid: boolean, invalidItems: Array, freshData: Map}>}
 */
export async function revalidateCart(items) {
  const results = await Promise.all(
    items.map(item => revalidateCartItem(item))
  );

  const invalidItems = [];
  const freshData = new Map();

  results.forEach((result, idx) => {
    if (!result.valid) {
      invalidItems.push({
        item: items[idx],
        error: result.error,
        errorType: result.errorType
      });
    } else if (result.fresh) {
      freshData.set(items[idx].vehicle_id, result.fresh);
    }
  });

  return {
    valid: invalidItems.length === 0,
    invalidItems,
    freshData
  };
}

// Helper untuk format rupiah (inline, avoid circular import)
function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount);
}
