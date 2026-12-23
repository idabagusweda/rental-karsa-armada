<?php

namespace App\Providers;

use App\Mail\ResetPasswordMail;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Connection;
use Illuminate\Database\Connectors\PostgresConnector;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();
        $this->configurePasswordReset();
        $this->configureDatabaseConnector();
    }

    /**
     * Neon requires either libpq >= 14 (SNI) or an explicit endpoint ID in the
     * connection options. The Vercel PHP runtime ships libpq 13, so append
     * options='endpoint=<host-prefix>' to every pgsql DSN when a Neon host is
     * detected. No-op for local MySQL/other drivers.
     */
    private function configureDatabaseConnector(): void
    {
        DB::extend('pgsql', function ($config, $name) {
            $host = $config['host'] ?? '';
            if (str_contains($host, 'neon.tech')) {
                $endpoint = explode('.', $host)[0];
                $config['server_options_dsntail'] = "options='endpoint={$endpoint}'";
            }

            $connector = new class extends PostgresConnector
            {
                public function connect(array $config)
                {
                    $connection = parent::connect($config);

                    return $connection;
                }

                protected function getDsn(array $config)
                {
                    $dsn = parent::getDsn($config);
                    if (! empty($config['server_options_dsntail'])) {
                        $dsn .= ';'.$config['server_options_dsntail'];
                    }

                    return $dsn;
                }
            };

            $connection = $connector->connect($config);

            return new Connection($connection, $config['database'] ?? '', $config['prefix'] ?? '', $config);
        });
    }

    /**
     * Named rate limiters for the public authentication surface.
     *
     * Login is keyed by email + IP so one attacker cannot lock out a
     * legitimate user by hammering their address from a different host,
     * and register is keyed by IP to stop account-farming floods.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('login', function (Request $request) {
            $email = Str::lower((string) $request->input('email'));

            return [
                Limit::perMinute(5)->by('login:email:'.$email.'|'.$request->ip()),
                Limit::perMinute(20)->by('login:ip:'.$request->ip()),
            ];
        });

        RateLimiter::for('register', function (Request $request) {
            return Limit::perMinute(5)->by('register:'.$request->ip());
        });

        RateLimiter::for('password-reset', function (Request $request) {
            $email = Str::lower((string) $request->input('email'));

            return [
                Limit::perMinute(3)->by('password-reset:email:'.$email.'|'.$request->ip()),
                Limit::perMinute(10)->by('password-reset:ip:'.$request->ip()),
            ];
        });

        RateLimiter::for('payment-submit', function (Request $request) {
            return Limit::perMinute(10)->by('payment-submit:'.($request->user()?->id ?? $request->ip()));
        });

        RateLimiter::for('review-submit', function (Request $request) {
            return Limit::perMinute(5)->by('review-submit:'.($request->user()?->id ?? $request->ip()));
        });
    }

    /**
     * Send the reset link through our own queued Mailable so it uses the
     * branded template, and point the link at the SPA instead of a Blade page.
     */
    private function configurePasswordReset(): void
    {
        ResetPassword::createUrlUsing(function (object $user, string $token) {
            $frontend = rtrim((string) config('services.frontend_url'), '/');
            $email = urlencode((string) $user->email);

            return $frontend.'/reset-password?token='.$token.'&email='.$email;
        });

        ResetPassword::toMailUsing(function (object $user, string $token) {
            $frontend = rtrim((string) config('services.frontend_url'), '/');
            $email = urlencode((string) $user->email);
            $url = $frontend.'/reset-password?token='.$token.'&email='.$email;

            return (new ResetPasswordMail(
                customerName: (string) ($user->name ?: 'Pelanggan'),
                resetUrl: $url,
                expiresInMinutes: (int) config('auth.passwords.users.expire', 60),
            ))->to($user->email);
        });
    }
}
