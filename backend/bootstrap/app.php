<?php

use App\Http\Middleware\IsAdmin;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->redirectGuestsTo(fn () => null);

        $middleware->append(SecurityHeaders::class);

        $middleware->alias([
            'is_admin' => IsAdmin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Never leak stack traces, file paths, SQL, or connection details to
        // API clients. The API has no developer-facing error page: even when
        // APP_DEBUG is accidentally left on, a JSON consumer only receives a
        // sanitised message. Detailed traces still go to the log.
        $exceptions->render(function (Throwable $exception, Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null; // Web pages keep the framework's error page.
            }

            $status = match (true) {
                $exception instanceof ValidationException => $exception->status,
                $exception instanceof AuthenticationException => 401,
                $exception instanceof AuthorizationException => 403,
                $exception instanceof ModelNotFoundException => 404,
                $exception instanceof HttpExceptionInterface => $exception->getStatusCode(),
                default => 500,
            };

            $message = match (true) {
                $exception instanceof ValidationException => $exception->getMessage(),
                $status === 404 => 'Data yang diminta tidak ditemukan.',
                $status === 403 => 'Anda tidak memiliki akses untuk tindakan ini.',
                $status === 401 => 'Sesi Anda telah berakhir. Silakan login kembali.',
                $status === 405 => 'Metode HTTP tidak diizinkan untuk endpoint ini.',
                $status === 429 => 'Terlalu banyak permintaan. Coba lagi beberapa saat.',
                $status >= 500 => 'Terjadi kesalahan pada server. Silakan coba lagi nanti.',
                default => $exception->getMessage() ?: 'Permintaan tidak dapat diproses.',
            };

            $payload = ['message' => $message];

            if ($exception instanceof ValidationException) {
                $payload['errors'] = $exception->errors();
            }

            return response()->json($payload, $status);
        });
    })->create();
