import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-24 gap-4 bg-black min-h-screen">
      <p className="text-7xl font-bold text-white">404</p>
      <h1 className="text-2xl font-bold text-white">Halaman Tidak Ditemukan</h1>
      <p className="text-gray-400">
        Maaf, halaman yang Anda cari tidak ada atau telah dipindahkan.
      </p>
      <Link
        to="/"
        className="mt-2 inline-block bg-white hover:bg-zinc-200 text-black font-semibold px-6 py-2 rounded-xl transition-colors shadow-sm"
      >
        Kembali ke Beranda
      </Link>
    </div>
  )
}

export default NotFound
