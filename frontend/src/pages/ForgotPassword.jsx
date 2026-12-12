import { useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import { handleApiError } from '../utils/apiError';
import AuthField from '../components/auth/AuthField';

const MailIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.206" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
);

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError('');

    try {
      await client.post('/api/auth/password/forgot', { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Lupa Kata Sandi?
        </h1>
        <p className="text-sm text-gray-400 mt-2 font-medium">
          Masukkan email akun Rental Karsa. Kami akan mengirim tautan untuk membuat kata sandi baru.
        </p>
      </div>

      {sent ? (
        <div className="space-y-5">
          <div
            className="rounded-xl border border-emerald-800/60 bg-emerald-950/40 p-4 text-sm font-semibold text-emerald-200"
            role="status"
          >
            Jika email tersebut terdaftar, tautan reset sudah dikirim. Periksa kotak masuk dan folder spam.
          </div>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black transition-colors hover:bg-zinc-200"
          >
            Kembali ke Login
          </Link>
        </div>
      ) : (
        <>
          {error && (
            <div
              className="mb-6 rounded-xl border border-red-800/60 bg-red-950/50 p-4 text-sm font-semibold text-red-200"
              role="alert"
              aria-live="assertive"
            >
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <AuthField
              id="email"
              label="Alamat Email"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError('');
              }}
              disabled={loading}
              icon={<MailIcon />}
            />

            <div className="pt-2">
              <button
                className="w-full rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black shadow-sm transition-all hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Mengirim...' : 'Kirim Tautan Reset'}
              </button>
            </div>
          </form>

          <p className="mt-6 text-sm font-medium text-gray-400">
            Ingat kata sandi?
            <Link
              to="/login"
              className="ml-1 font-semibold text-zinc-400 underline underline-offset-4 transition-colors hover:text-white"
            >
              Masuk di sini
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
