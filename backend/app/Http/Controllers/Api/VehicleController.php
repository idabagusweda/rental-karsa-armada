<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VehicleResource;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class VehicleController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $vehicles = Vehicle::query()
            ->with('category')
            ->withAvg('reviews', 'rating')
            // Vehicles under maintenance are not rentable; keep them out of
            // the public catalogue entirely rather than relying on the client
            // to filter them.
            ->when(! $request->boolean('include_maintenance'), function ($query) {
                $query->where('status', '!=', 'maintenance');
            })
            ->when($request->filled('category_id'), function ($query) use ($request) {
                $query->where('category_id', $request->integer('category_id'));
            })
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('license_plate', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('min_rating'), function ($query) use ($request) {
                $query->having(
                    'reviews_avg_rating',
                    '>=',
                    $request->float('min_rating')
                );
            })
            ->orderBy('name')
            ->get();

        return VehicleResource::collection($vehicles);
    }

    public function show(Vehicle $vehicle): VehicleResource
    {
        $vehicle->load([
            'category',
            'reviews.user',
        ]);

        $vehicle->loadAvg('reviews', 'rating');

        return new VehicleResource($vehicle);
    }

    public function bookedDates(Vehicle $vehicle): JsonResponse
    {
        $bookedDates = $vehicle->rentalItems()
            ->select(['start_date', 'end_date'])
            ->whereIn('status', ['pending', 'active'])
            ->whereHas('rental', function ($query) {
                $query->where('status', '!=', 'cancelled');
            })
            ->orderBy('start_date')
            ->get()
            ->map(fn ($rentalItem) => [
                'start_date' => $rentalItem->start_date->toDateString(),
                'end_date' => $rentalItem->end_date->toDateString(),
            ])
            ->values();

        return response()->json([
            'data' => $bookedDates,
        ]);
    }
}
