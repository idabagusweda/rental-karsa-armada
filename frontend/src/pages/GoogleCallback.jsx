import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function GoogleCallback() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');
  const [error, setError] = useState('');
  const exchangePromise = useRef(null);
  const navigate = useNavigate();
  const { completeGoogleLogin } = useAuth();

  useEffect(() => {
    if (!code) {
      setError('Kode autentikasi Google tidak ditemukan. Silakan coba login kembali.');
      return undefined;
    }

    // Reuse the same promise during React StrictMode's development effect replay.
    if (!exchangePromise.current) {
      exchangePromise.current = completeGoogleLogin(code);
    }

    let active = true;

    exchangePromise.current
      .then((result) => {
        if (active) {
          navigate(result.redirect_to || '/', { replace: true });
        }
      })
      .catch(() => {
        if (active) {
          setError('Login dengan Google belum berhasil. Silakan kembali dan coba lagi.');
        }
      });

    return () => {
      active = false;
    };
  }, [code, completeGoogleLogin, navigate]);

  return (
    <div className="w-full text-center">
      {error ? (
        <>
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-zinc-200">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.86 1.82 18.14A2 2 0 0 0 3.54 21h16.92a2 2 0 0 0 1.72-2.86L13.72 3.86a2 2 0 0 0-3.42 0Z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">Login Google gagal</h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">{error}</p>
          <Link to="/login" className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200">
            Kembali ke Login
          </Link>
        </>
      ) : (
        <>
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800">
            <svg className="h-6 w-6 animate-spin text-white" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">Menghubungkan akun Google</h1>
          <p className="mt-3 text-sm text-zinc-400">Kami sedang menyelesaikan proses login Rental Karsa.</p>
        </>
      )}
    </div>
  );
}
