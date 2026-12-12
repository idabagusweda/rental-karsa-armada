<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreVehicleRequest;
use App\Http\Requests\Admin\UpdateVehicleRequest;
use App\Http\Resources\VehicleResource;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class VehicleController extends Controller
{
    public function store(StoreVehicleRequest $request): JsonResponse
    {
        $data = $request->validated();

        if ($request->hasFile('image')) {
            $data['image_url'] = $request->file('image')->store('vehicles', 'public');
        }

        unset($data['image']);

        $vehicle = Vehicle::create($data);

        return response()->json([
            'message' => 'Kendaraan berhasil ditambahkan.',
            'vehicle' => new VehicleResource($vehicle->load('category')),
        ], 201);
    }

    public function update(
        UpdateVehicleRequest $request,
        Vehicle $vehicle
    ): JsonResponse {
        $data = $request->validated();

        if (isset($data['status'])
            && $data['status'] !== $vehicle->status
            && ($vehicle->status === 'rented' || $data['status'] === 'rented')) {
            throw ValidationException::withMessages([
                'status' => ['Status "rented" hanya diatur otomatis oleh sistem (serah terima dan pengembalian).'],
            ]);
        }

        if ($request->hasFile('image')) {
            if ($vehicle->image_url) {
                Storage::disk('public')->delete($vehicle->image_url);
            }

            $data['image_url'] = $request->file('image')->store('vehicles', 'public');
        }

        unset($data['image']);

        $vehicle->update($data);

        return response()->json([
            'message' => 'Kendaraan berhasil diperbarui.',
            'vehicle' => new VehicleResource($vehicle->load('category')),
        ]);
    }

    public function destroy(Vehicle $vehicle): JsonResponse
    {
        $inUse = $vehicle->rentalItems()
            ->whereIn('status', ['pending', 'active'])
            ->whereHas('rental', fn ($q) => $q->whereNotIn('status', ['cancelled', 'completed']))
            ->exists();

        if ($inUse) {
            return response()->json([
                'message' => 'Kendaraan tidak dapat dihapus karena masih memiliki pesanan aktif atau menunggu.',
            ], 422);
        }

        $vehicle->delete();

        return response()->json(['message' => 'Kendaraan berhasil dihapus.']);
    }
}
