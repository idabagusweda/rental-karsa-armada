import axios from 'axios';

// Poin 9: Validasi VITE_API_URL wajib untuk production
const apiUrl = import.meta.env.VITE_API_URL;

if (!apiUrl) {
  console.error(
    '❌ VITE_API_URL tidak dikonfigurasi!\n\n' +
    'Aplikasi tidak dapat berjalan tanpa VITE_API_URL.\n' +
    'Untuk development: set VITE_API_URL=http://localhost:8000 di .env\n' +
    'Untuk production: set VITE_API_URL di environment variables deployment.\n\n' +
    'Lihat frontend/.env.example untuk contoh.'
  );
  
  // Throw error untuk mencegah app load dengan config salah
  throw new Error(
    'VITE_API_URL tidak dikonfigurasi. ' +
    'Set environment variable VITE_API_URL sebelum build/deploy. ' +
    'Lihat .env.example untuk contoh.'
  );
}

const client = axios.create({
  baseURL: apiUrl,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Interceptor Request: attach Bearer token
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor Response: Handle 401
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Hapus token jika ditolak
      localStorage.removeItem('token');

      // Beri tahu AuthContext agar state user dibersihkan
      // (interceptor tidak punya akses ke React state)
      window.dispatchEvent(new Event('auth:expired'));

      // Arahkan ke /login hanya jika berada di rute terproteksi
      const protectedRoutes = ['/cart', '/checkout', '/rentals', '/admin'];
      const currentPath = window.location.pathname;
      const isProtected = protectedRoutes.some(route => currentPath.startsWith(route));

      if (isProtected) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default client;
