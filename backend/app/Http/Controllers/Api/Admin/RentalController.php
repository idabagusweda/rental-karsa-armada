<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\RentalResource;
use App\Models\Rental;
use App\Services\NotificationService;
use App\Services\RentalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class RentalController extends Controller
{
    private const STATUSES = [
        'pending',
        'approved',
        'active',
        'completed',
        'cancelled',
    ];

    public function __construct(
        private RentalService $rentalService,
        private NotificationService $notificationService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Rental::query()->with([
            'user',
            'items.vehicle',
            'payments',
        ]);

        if ($request->query('status') !== null) {
            $request->validate([
                'status' => ['required', 'string'],
            ]);

            $statuses = array_map(
                'trim',
                explode(',', $request->query('status'))
            );

            Validator::make(
                ['status' => $statuses],
                [
                    'status' => ['required', 'array', 'min:1'],
                    'status.*' => ['required', Rule::in(self::STATUSES)],
                ]
            )->validate();

            $query->whereIn('status', array_unique($statuses));
        }

        return response()->json([
            'rentals' => RentalResource::collection(
                $query->latest()->paginate(
                    (int) min(100, max(1, $request->integer('per_page', 25)))
                )
            ),
        ]);
    }

    public function show(Rental $rental): JsonResponse
    {
        return response()->json([
            'rental' => new RentalResource($rental->load([
                'user',
                'items.vehicle',
                'payments',
            ])),
        ]);
    }

    public function handover(Request $request, Rental $rental): JsonResponse
    {
        $updatedRental = $this->rentalService->handover(
            $request->user(),
            $rental
        )->load(['user', 'payments']);

        // RentalService has committed the handover before notifying the customer.
        $this->notificationService->vehicleHandedOver($updatedRental);

        return response()->json([
            'message' => 'Kendaraan berhasil diserahkan kepada customer.',
            'rental' => new RentalResource($updatedRental),
        ]);
    }
}
