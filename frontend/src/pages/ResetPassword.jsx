import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import client from '../api/client';
import { handleApiError } from '../utils/apiError';
import AuthField from '../components/auth/AuthField';
import PasswordField from '../components/auth/PasswordField';

const MailIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.206" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
);

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token') || '';
  const initialEmail = useMemo(() => searchParams.get('email') || '', [searchParams]);

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [done, setDone] = useState(false);

  const missingToken = !token;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading || missingToken) return;

    if (password.length < 8) {
      setFieldErrors({ password: 'Kata sandi minimal 8 karakter.' });
      return;
    }
    if (password !== passwordConfirmation) {
      setFieldErrors({ password_confirmation: 'Konfirmasi kata sandi tidak cocok.' });
      return;
    }

    setLoading(true);
    setError('');
    setFieldErrors({});

    try {
      await client.post('/api/auth/password/reset', {
        token,
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });
      setDone(true);
      window.setTimeout(() => navigate('/login', { replace: true }), 2500);
    } catch (err) {
      const response = err.response;
      if (response?.status === 422 && response.data?.errors) {
        const mapped = {};
        Object.entries(response.data.errors).forEach(([field, messages]) => {
          mapped[field] = Array.isArray(messages) ? messages[0] : messages;
        });
        setFieldErrors(mapped);
        setError(mapped.email || mapped.password || 'Tautan reset tidak valid atau sudah kedaluwarsa.');
      } else {
        setError(handleApiError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Buat Kata Sandi Baru
        </h1>
        <p className="text-sm text-gray-400 mt-2 font-medium">
          Pilih kata sandi baru untuk akun Rental Karsa kamu.
        </p>
      </div>

      {missingToken && (
        <div className="mb-6 rounded-xl border border-red-800/60 bg-red-950/50 p-4 text-sm font-semibold text-red-200" role="alert">
          Tautan reset tidak lengkap. Minta tautan baru dari halaman lupa kata sandi.
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-800/60 bg-red-950/50 p-4 text-sm font-semibold text-red-200" role="alert" aria-live="assertive">
          {error}
        </div>
      )}

      {done ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/40 p-4 text-sm font-semibold text-emerald-200" role="status">
            Kata sandi berhasil diubah. Mengalihkan ke halaman login...
          </div>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black transition-colors hover:bg-zinc-200"
          >
            Masuk Sekarang
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <AuthField
            id="email"
            label="Alamat Email"
            type="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={fieldErrors.email}
            disabled={loading || missingToken}
            icon={<MailIcon />}
          />

          <PasswordField
            id="password"
            label="Kata Sandi Baru"
            placeholder="Minimal 8 karakter"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError('');
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
            }}
            error={fieldErrors.password}
            disabled={loading || missingToken}
          />

          <PasswordField
            id="password_confirmation"
            label="Ulangi Kata Sandi Baru"
            placeholder="Ulangi kata sandi"
            value={passwordConfirmation}
            onChange={(event) => {
              setPasswordConfirmation(event.target.value);
              if (fieldErrors.password_confirmation) {
                setFieldErrors((prev) => ({ ...prev, password_confirmation: '' }));
              }
            }}
            error={fieldErrors.password_confirmation}
            disabled={loading || missingToken}
          />

          <div className="pt-2">
            <button
              className="w-full rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black shadow-sm transition-all hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
              type="submit"
              disabled={loading || missingToken}
            >
              {loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
            </button>
          </div>
        </form>
      )}

      <p className="mt-6 text-sm font-medium text-gray-400">
        <Link
          to="/forgot-password"
          className="font-semibold text-zinc-400 underline underline-offset-4 transition-colors hover:text-white"
        >
          Minta tautan reset baru
        </Link>
      </p>
    </div>
  );
}
