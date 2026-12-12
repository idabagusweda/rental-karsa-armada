import axios from 'axios';

// VITE_API_URL is mandatory: without it every request would hit the SPA's own
// origin. Fail loudly at startup rather than silently breaking integration.
const apiUrl = import.meta.env.VITE_API_URL;

if (!apiUrl) {
  throw new Error(
    'VITE_API_URL tidak dikonfigurasi. Set environment variable VITE_API_URL ' +
    'sebelum build/deploy. Lihat frontend/.env.example untuk contoh.'
  );
}

const client = axios.create({
  baseURL: apiUrl,
  // A hung API must not leave the UI spinning forever.
  timeout: 20000,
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
