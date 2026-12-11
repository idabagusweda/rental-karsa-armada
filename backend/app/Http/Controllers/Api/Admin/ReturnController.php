<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Returns\StoreReturnRequest;
use App\Http\Resources\ReturnResource;
use App\Models\ReturnModel;
use App\Services\NotificationService;
use App\Services\ReturnService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ReturnController extends Controller
{
    public function __construct(
        private ReturnService $returnService,
        private NotificationService $notificationService,
    ) {}

    public function store(StoreReturnRequest $request): JsonResponse
    {
        $return = $this->returnService->create(
            $request->user(),
            $request->validated()
        );

        // ReturnService has committed its changes before notifying the customer.
        $this->notificationService->vehicleReturned($return);

        return response()->json([
            'message' => 'Pengembalian kendaraan berhasil diproses.',
            'return' => new ReturnResource($return),
        ], 201);
    }

    public function index(): AnonymousResourceCollection
    {
        $returns = ReturnModel::query()
            ->with([
                'rentalItem.rental.user',
                'rentalItem.vehicle',
            ])
            ->latest()
            ->get();

        return ReturnResource::collection($returns);
    }
}
