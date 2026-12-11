/**
 * Menangani galat dari Axios dan mengembalikan pesan yang ramah pengguna.
 * @param {Error} error Objek error dari catch(error)
 * @returns {string} Pesan galat
 */
export const handleApiError = (error) => {
  if (!error.response) {
    return 'Gagal terhubung ke server. Pastikan server backend Anda sedang berjalan.';
  }

  const { status, data } = error.response;

  if (status === 404) {
    return 'Data yang diminta tidak ditemukan (404).';
  }

  if (status === 422) {
    if (data.errors) {
      // Ambil pesan error pertama dari validasi Laravel
      const firstKey = Object.keys(data.errors)[0];
      return data.errors[firstKey][0];
    }
    return data.message || 'Terdapat kesalahan pada isian form Anda.';
  }

  if (status === 401) {
    return 'Sesi Anda telah berakhir. Silakan login kembali.';
  }
  
  if (status === 403) {
    return 'Anda tidak memiliki akses untuk melakukan tindakan ini.';
  }

  if (status >= 500) {
    return 'Terjadi kesalahan pada server (500). Silakan coba lagi nanti.';
  }

  return data?.message || 'Terjadi kesalahan yang tidak diketahui.';
};

const CREDENTIAL_MESSAGE = 'Email atau kata sandi salah.';

/**
 * Menerjemahkan pesan validasi Laravel umum ke Bahasa Indonesia.
 * Pesan yang tidak dikenal dikembalikan apa adanya.
 */
export const translateMessage = (message, field) => {
  const msg = String(message || '');
  const lower = msg.toLowerCase();
  if (lower.includes('confirmation does not match')) return 'Konfirmasi kata sandi tidak cocok.';
  if (lower.includes('has already been taken')) {
    return field === 'email' ? 'Email sudah terdaftar.' : msg;
  }
  if (lower.includes('must be at least 8 characters')) return 'Kata sandi minimal 8 karakter.';
  if (lower.includes('field is required')) return 'Kolom ini wajib diisi.';
  if (lower.includes('must be a valid email address')) return 'Format email tidak valid.';
  if (
    lower.includes('email atau password tidak sesuai') ||
    lower.includes('credentials do not match') ||
    lower.includes('invalid credentials')
  ) {
    return CREDENTIAL_MESSAGE;
  }
  return msg;
};

/**
 * Memecah galat auth menjadi galat per-field dan galat global (non-field).
 * @returns {{ global: string, fields: Record<string, string> }}
 */
export const parseAuthError = (error) => {
  const result = { global: '', fields: {} };
  const response = error?.response;

  if (response?.status === 422 && response.data?.errors) {
    Object.entries(response.data.errors).forEach(([field, messages]) => {
      const raw = Array.isArray(messages) ? messages[0] : messages;
      const text = translateMessage(raw, field);
      if (text === CREDENTIAL_MESSAGE) {
        result.global = text;
      } else if (field === 'password' && String(raw).toLowerCase().includes('confirmation')) {
        result.fields.password_confirmation = text;
      } else {
        result.fields[field] = text;
      }
    });
    return result;
  }

  if (response?.status === 401) {
    result.global = CREDENTIAL_MESSAGE;
    return result;
  }

  result.global = translateMessage(handleApiError(error));
  return result;
};

/**
 * Poin 6: Parse 422 checkout errors dengan mapping index ke cart items
 * Laravel return keys seperti 'items.0.start_date', 'items.1.vehicle_id'
 * @param {Error} error - Axios error object
 * @param {Array} cartItems - Array cart items untuk mapping index
 * @returns {Array<{itemIndex: number, itemName: string, error: string}>}
 */
export const parseCheckoutErrors = (error, cartItems = []) => {
  const result = [];
  const response = error?.response;

  if (response?.status !== 422 || !response.data?.errors) {
    return result;
  }

  const errors = response.data.errors;

  // Parse keys seperti 'items.0.start_date' atau flat 'items'
  Object.entries(errors).forEach(([key, messages]) => {
    const message = Array.isArray(messages) ? messages[0] : messages;
    
    // Match 'items.X.*' pattern
    const match = key.match(/^items\.(\d+)/);
    if (match) {
      const index = parseInt(match[1], 10);
      const item = cartItems[index];
      result.push({
        itemIndex: index,
        itemName: item?.name || item?.vehicle?.name || `Kendaraan #${index + 1}`,
        error: message,
        field: key
      });
    } else if (key === 'items') {
      // Flat error pada 'items' (maintenance, overlap dari RentalService)
      // Tidak ada index spesifik, apply ke semua atau tampilkan global
      result.push({
        itemIndex: null,
        itemName: 'Umum',
        error: message,
        field: key
      });
    }
  });

  return result;
};
