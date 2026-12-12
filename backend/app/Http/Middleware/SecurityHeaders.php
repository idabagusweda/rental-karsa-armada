<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Adds baseline browser-hardening headers to every response.
 *
 * The SPA is served from a separate origin, so framing is denied outright
 * and no CSP is emitted here (the SPA host owns its own CSP). The API only
 * needs to refuse sniffing, framing, and referrer leakage.
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $headers = [
            'X-Content-Type-Options' => 'nosniff',
            'X-Frame-Options' => 'DENY',
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            'Permissions-Policy' => 'camera=(), microphone=(), geolocation=()',
            'Cross-Origin-Resource-Policy' => 'same-site',
        ];

        // HSTS only makes sense over HTTPS and must never be sent for local
        // plaintext development, where the browser would pin localhost.
        if ($request->secure()) {
            $headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
        }

        foreach ($headers as $name => $value) {
            if (! $response->headers->has($name)) {
                $response->headers->set($name, $value);
            }
        }

        // Do not advertise the PHP runtime version to clients.
        $response->headers->remove('X-Powered-By');

        return $response;
    }
}
