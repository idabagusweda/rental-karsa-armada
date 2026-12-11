<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Socialite\Socialite;
use Throwable;

class GoogleAuthController extends Controller
{
    private const GRANT_PREFIX = 'oauth:google:grant:';

    /**
     * Start Google's OAuth authorization-code flow.
     */
    public function redirect(Request $request)
    {
        if (! config('services.google.client_id') ||
            ! config('services.google.client_secret') ||
            ! config('services.google.redirect')) {
            return $this->redirectToLogin('not_configured');
        }

        $requestedPath = $request->query('redirect', '/');
        $request->session()->put('auth.google.redirect_to', $this->safeFrontendPath($requestedPath));

        try {
            return Socialite::driver('google')
                ->scopes(['openid', 'email', 'profile'])
                ->redirect();
        } catch (Throwable $exception) {
            Log::warning('Google OAuth redirect could not be started.', [
                'exception' => $exception::class,
            ]);

            return $this->redirectToLogin('not_configured');
        }
    }

    /**
     * Handle Google's callback, provision/link the local account, and issue a
     * short-lived one-time code for the SPA. The Sanctum token never goes in URL.
     */
    public function callback(Request $request)
    {
        if ($request->filled('error')) {
            $request->session()->forget('auth.google.redirect_to');

            return $this->redirectToLogin(
                $request->query('error') === 'access_denied' ? 'cancelled' : 'failed'
            );
        }

        try {
            // Keep Socialite's state validation enabled. Do not use stateless().
            $googleUser = Socialite::driver('google')->user();

            $googleId = trim((string) $googleUser->getId());
            $email = Str::lower(trim((string) $googleUser->getEmail()));
            $rawGoogleUser = (array) ($googleUser->user ?? []);
            $emailVerified = filter_var(
                $rawGoogleUser['email_verified'] ?? $rawGoogleUser['verified_email'] ?? false,
                FILTER_VALIDATE_BOOLEAN
            );

            if ($googleId === '' || $email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
                return $this->redirectToLogin('invalid_google_profile');
            }

            // Only verified Google email addresses may create/link Rental Karsa accounts.
            if (! $emailVerified) {
                return $this->redirectToLogin('email_unverified');
            }

            $user = DB::transaction(function () use ($googleId, $email, $googleUser): ?User {
                $user = User::query()
                    ->where('google_id', $googleId)
                    ->lockForUpdate()
                    ->first();

                if ($user) {
                    return $user;
                }

                // Link an existing password account by email without changing its
                // password, role, or profile fields. This preserves seeded admins.
                $user = User::query()
                    ->whereRaw('LOWER(email) = ?', [$email])
                    ->lockForUpdate()
                    ->first();

                if ($user) {
                    if ($user->google_id !== null && ! hash_equals($user->google_id, $googleId)) {
                        return null;
                    }

                    $user->forceFill([
                        'google_id' => $googleId,
                        'email_verified_at' => $user->email_verified_at ?? now(),
                    ])->save();

                    return $user;
                }

                $newUser = User::create([
                    'name' => $googleUser->getName() ?: Str::before($email, '@'),
                    'email' => $email,
                    'google_id' => $googleId,
                    'password' => Hash::make(Str::random(64)),
                    'role' => 'customer',
                ]);

                // email_verified_at is intentionally set internally, not mass-assigned.
                $newUser->forceFill(['email_verified_at' => now()])->save();

                return $newUser;
            });

            if (! $user) {
                return $this->redirectToLogin('account_conflict');
            }

            $redirectTo = $this->safeFrontendPath(
                $request->session()->pull('auth.google.redirect_to', '/')
            );

            $oneTimeCode = Str::random(64);
            Cache::put(
                self::GRANT_PREFIX.hash('sha256', $oneTimeCode),
                [
                    'user_id' => $user->id,
                    'redirect_to' => $redirectTo,
                ],
                now()->addMinutes(2)
            );

            $frontendUrl = rtrim((string) config('services.frontend_url'), '/');

            return redirect()->away(
                $frontendUrl.'/auth/google/callback?code='.urlencode($oneTimeCode)
            );
        } catch (Throwable $exception) {
            Log::warning('Google OAuth callback failed.', [
                'exception' => $exception::class,
            ]);

            return $this->redirectToLogin('failed');
        }
    }

    /**
     * Exchange a short-lived, single-use callback code for a Sanctum API token.
     */
    public function exchange(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'min:40', 'max:100'],
        ]);

        $grant = Cache::pull(self::GRANT_PREFIX.hash('sha256', $validated['code']));

        if (! is_array($grant) || empty($grant['user_id'])) {
            throw ValidationException::withMessages([
                'code' => ['Kode login Google tidak valid, sudah digunakan, atau kedaluwarsa. Silakan coba lagi.'],
            ]);
        }

        $user = User::query()->find($grant['user_id']);

        if (! $user) {
            throw ValidationException::withMessages([
                'code' => ['Akun Google tidak ditemukan. Silakan coba login kembali.'],
            ]);
        }

        // Follow the existing email/password login policy: keep one active API token.
        $user->tokens()->delete();
        $token = $user->createToken('api-token')->plainTextToken;

        return response()->json([
            'message' => 'Login dengan Google berhasil.',
            'user' => $user,
            'token' => $token,
            'redirect_to' => $this->safeFrontendPath($grant['redirect_to'] ?? '/'),
        ]);
    }

    private function redirectToLogin(string $reason)
    {
        $frontendUrl = rtrim((string) config('services.frontend_url'), '/');

        return redirect()->away($frontendUrl.'/login?google_error='.urlencode($reason));
    }

    /**
     * Only allow a local SPA path to prevent open redirects.
     */
    private function safeFrontendPath(mixed $path): string
    {
        if (! is_string($path) ||
            ! Str::startsWith($path, '/') ||
            Str::startsWith($path, '//') ||
            Str::contains($path, ['\\', "\r", "\n"])) {
            return '/';
        }

        return $path;
    }
}
