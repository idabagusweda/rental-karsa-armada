import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { parseAuthError } from '../utils/apiError';
import AuthField from '../components/auth/AuthField';
import PasswordField from '../components/auth/PasswordField';

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="currentColor"></path>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="currentColor"></path>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="currentColor"></path>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="currentColor"></path>
    <path d="M1 1h22v22H1z" fill="none"></path>
  </svg>
);

const AppleIcon = () => (
  <svg className="w-4 h-4 fill-current text-white" viewBox="0 0 24 24">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.36c.64-.78 1.08-1.86.96-2.95-1 .04-2.17.67-2.85 1.46-.59.68-1.12 1.78-.98 2.83 1.12.09 2.23-.56 2.87-1.34z"></path>
  </svg>
);

const MailIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.206" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
  </svg>
);

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle } = useAuth();
  
  const from = location.state?.from || '/';

  useEffect(() => {
    const reason = new URLSearchParams(location.search).get('google_error');
    const messages = {
      not_configured: 'Login Google belum dikonfigurasi oleh administrator aplikasi.',
      cancelled: 'Proses login Google dibatalkan.',
      email_unverified: 'Google belum mengonfirmasi alamat email akun tersebut.',
      invalid_google_profile: 'Google tidak memberikan informasi akun yang valid.',
      account_conflict: 'Email tersebut sudah terhubung ke akun Google yang berbeda.',
      failed: 'Login Google gagal. Silakan coba kembali.'
    };

    if (reason) setError(messages[reason] || messages.failed);
  }, [location.search]);

  const handleGoogleLogin = () => {
    setGoogleLoading(true);
    setError('');
    try {
      loginWithGoogle(from);
    } catch (loginError) {
      setGoogleLoading(false);
      setError(loginError.message || 'Login Google tidak dapat dimulai.');
    }
  };

  const validateEmail = (val) => {
    if (!val) return 'Email tidak boleh kosong';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(val)) return 'Format email tidak valid';
    return '';
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (emailError) setEmailError('');
  };

  const handleEmailBlur = () => {
    setEmailError(validateEmail(email));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const eError = validateEmail(email);
    if (eError) {
      setEmailError(eError);
      return;
    }

    if (!password) {
      setPasswordError('Kolom ini wajib diisi.');
      return;
    }

    setLoading(true);
    setError('');
    setPasswordError('');

    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      const { global, fields } = parseAuthError(err);
      setError(global);
      setEmailError(fields.email || '');
      setPasswordError(fields.password || '');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      {/* Form Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Masuk ke Akun
        </h1>
        <p className="text-sm text-gray-400 mt-2 font-medium">
          Belum memiliki akun Rental Karsa? 
          <Link 
            to="/register" 
            state={location.state}
            className="text-zinc-400 hover:text-white font-semibold underline underline-offset-4 transition-colors ml-1"
          >
            Daftar di sini
          </Link>
        </p>
      </div>

      {error && (
        <div className="mb-6 bg-red-950/50 border border-red-800/60 text-red-200 p-4 rounded-xl text-sm font-semibold flex items-start gap-2" role="alert" aria-live="assertive">
          <svg className="w-5 h-5 shrink-0 text-red-400 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          <span>{error}</span>
        </div>
      )}

      {/* Login Form */}
      <form className="space-y-4" data-purpose="login-form" onSubmit={handleSubmit}>
        
        <AuthField
          id="email"
          label="Alamat Email"
          type="email"
          placeholder="nama@email.com"
          value={email}
          onChange={handleEmailChange}
          onBlur={handleEmailBlur}
          error={emailError}
          disabled={loading}
          icon={<MailIcon />}
        />

        <PasswordField
          id="password"
          label="Kata Sandi"
          placeholder="Masukkan kata sandi"
          value={password}
          onChange={e => { setPassword(e.target.value); setError(''); if (passwordError) setPasswordError(''); }}
          error={passwordError}
          disabled={loading}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-zinc-400 underline underline-offset-4 transition-colors hover:text-white"
          >
            Lupa kata sandi?
          </Link>
        </div>

        {/* Submit CTA Button */}
        <div className="pt-2">
          <button 
            className="w-full py-3.5 px-6 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed" 
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Memproses...
              </span>
            ) : (
              <>
                <span>Masuk Sekarang</span>
                <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M17 8l4 4m0 0l-4 4m4-4H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                </svg>
              </>
            )}
          </button>
        </div>
        
        {/* Social Divider */}
        <div className="relative py-2 my-2">
          <div aria-hidden="true" className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-700"></div>
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-zinc-900 px-3 text-gray-500 font-medium tracking-wide">
              Atau masuk dengan
            </span>
          </div>
        </div>
        
        {/* Social Auth Buttons */}
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
          <button
            className="flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-zinc-700 bg-zinc-800 py-3 text-xs font-semibold text-gray-300 hover:bg-zinc-700 sm:text-sm transition-all hover:border-zinc-600 shadow-sm disabled:cursor-wait disabled:opacity-60"
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading || googleLoading}
          >
            <GoogleIcon />
            <span>{googleLoading ? 'Menghubungkan...' : 'Google'}</span>
          </button>
          <button
            className="flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-500 text-xs sm:text-sm font-semibold shadow-sm cursor-not-allowed"
            type="button"
            disabled
            aria-label="Login dengan Apple segera hadir"
            title="Login dengan Apple akan tersedia pada pembaruan berikutnya"
          >
            <AppleIcon />
            <span>Apple<span className="hidden min-[380px]:inline"> (Segera)</span></span>
          </button>
        </div>
      </form>
    </div>
  );
}
