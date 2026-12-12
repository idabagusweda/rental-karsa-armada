<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Rental\CancelRentalRequest;
use App\Http\Requests\Rental\StoreRentalRequest;
use App\Http\Resources\RentalResource;
use App\Models\Rental;
use App\Services\NotificationService;
use App\Services\RentalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RentalController extends Controller
{
    public function __construct(
        private RentalService $rentalService,
        private NotificationService $notificationService
    ) {}

    public function index(Request $request)
    {
        $perPage = (int) min(50, max(1, $request->integer('per_page', 20)));

        $rentals = $request->user()
            ->rentals()
            ->with([
                'items.vehicle.category',
                'items.addons',
                'items.review',
                'items.returns',
                'payments',
            ])
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        return RentalResource::collection($rentals);
    }

    public function store(StoreRentalRequest $request): JsonResponse
    {
        $rental = $this->rentalService->create(
            $request->user(),
            $request->validated()
        );

        // RentalService has completed its database transaction at this point.
        $this->notificationService->rentalCreated($rental);

        return response()->json([
            'message' => 'Checkout berhasil.',
            'rental' => new RentalResource($rental),
        ], 201);
    }

    public function show(Request $request, int $rental)
    {
        $rentalData = $request->user()
            ->rentals()
            ->with([
                'items.vehicle.category',
                'items.addons',
                'items.review',
                'payments',
            ])
            ->findOrFail($rental);

        return new RentalResource($rentalData);
    }

    public function cancel(
        CancelRentalRequest $request,
        int $rental
    ): JsonResponse {
        $rentalData = Rental::query()->findOrFail($rental);

        $cancelledRental = $this->rentalService->cancel(
            $request->user(),
            $rentalData
        );

        return response()->json([
            'message' => 'Rental berhasil dibatalkan.',
            'rental' => new RentalResource($cancelledRental),
        ]);
    }
}
