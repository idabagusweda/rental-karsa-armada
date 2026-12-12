<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Returns\StoreReturnRequest;
use App\Http\Resources\ReturnResource;
use App\Models\ReturnModel;
use App\Services\NotificationService;
use App\Services\ReturnService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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

    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = (int) min(100, max(1, $request->integer('per_page', 25)));

        $returns = ReturnModel::query()
            ->with([
                'rentalItem.rental.user',
                'rentalItem.vehicle',
            ])
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        return ReturnResource::collection($returns);
    }
}
