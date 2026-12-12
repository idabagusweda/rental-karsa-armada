<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Payment\StorePaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Payment;
use App\Services\NotificationService;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentController extends Controller
{
    public function __construct(
        private PaymentService $paymentService,
        private NotificationService $notificationService
    ) {}

    public function store(StorePaymentRequest $request): JsonResponse
    {
        $payment = $this->paymentService->create(
            $request->user(),
            $request->validated()
        );

        // PaymentService has completed its database transaction at this point.
        $this->notificationService->paymentSubmitted($payment);

        return response()->json([
            'message' => 'Pembayaran berhasil dibuat.',
            'payment' => new PaymentResource($payment),
        ], 201);
    }

    /**
     * Stream a payment proof file to its owner or an admin only.
     *
     * Proof of payment contains the customer's bank account details, so the
     * file lives on the private disk and is never served directly by the web
     * server.
     */
    public function proof(Request $request, Payment $payment): StreamedResponse
    {
        $user = $request->user();
        $payment->loadMissing('rental');

        abort_unless(
            $user && ($user->id === $payment->rental?->user_id || $user->role === 'admin'),
            403,
            'Anda tidak memiliki akses ke bukti pembayaran ini.'
        );

        abort_unless($payment->payment_proof, 404, 'Bukti pembayaran tidak tersedia.');

        $disk = Storage::disk('local');

        abort_unless($disk->exists($payment->payment_proof), 404, 'Berkas bukti pembayaran tidak ditemukan.');

        $mime = $disk->mimeType($payment->payment_proof) ?: 'application/octet-stream';
        $extension = pathinfo($payment->payment_proof, PATHINFO_EXTENSION);
        $filename = 'bukti-pembayaran-'.$payment->id.($extension ? '.'.$extension : '');

        return $disk->response($payment->payment_proof, $filename, [
            'Content-Type' => $mime,
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
