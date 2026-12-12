<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\PaymentResource;
use App\Models\Payment;
use App\Services\NotificationService;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PaymentController extends Controller
{
    public function __construct(
        private PaymentService $paymentService,
        private NotificationService $notificationService,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = (int) min(100, max(1, $request->integer('per_page', 25)));

        $payments = Payment::query()
            ->with(['rental.user', 'verifier'])
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        return PaymentResource::collection($payments);
    }

    public function verify(Request $request, Payment $payment): JsonResponse
    {
        $verifiedPayment = $this->paymentService->verify(
            $request->user(),
            $payment,
            ['status' => 'verified']
        );

        // The verification transaction has committed before this notification.
        $this->notificationService->paymentProcessed($verifiedPayment);

        return response()->json([
            'message' => 'Pembayaran berhasil diverifikasi.',
            'payment' => new PaymentResource($verifiedPayment),
        ]);
    }

    public function reject(Request $request, Payment $payment): JsonResponse
    {
        $request->validate([
            'rejection_reason' => ['required', 'string', 'max:500'],
        ]);

        $rejectedPayment = $this->paymentService->verify(
            $request->user(),
            $payment,
            [
                'status' => 'rejected',
                'rejection_reason' => $request->string('rejection_reason')->toString(),
            ]
        );

        // The rejection transaction has committed before this notification.
        $this->notificationService->paymentProcessed($rejectedPayment);

        return response()->json([
            'message' => 'Pembayaran berhasil ditolak.',
            'payment' => new PaymentResource($rejectedPayment),
        ]);
    }
}
