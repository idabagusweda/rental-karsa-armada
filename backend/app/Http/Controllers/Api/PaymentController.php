<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Payment\StorePaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Services\NotificationService;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;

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
}
