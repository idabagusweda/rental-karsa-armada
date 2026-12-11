<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AddonRequest;
use App\Http\Resources\AddonResource;
use App\Models\Addon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AddonController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return AddonResource::collection(Addon::query()->orderBy('name')->get());
    }

    public function store(AddonRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['is_active'] = $data['is_active'] ?? true;
        $addon = Addon::create($data);

        return response()->json([
            'message' => 'Add-on berhasil ditambahkan.',
            'addon' => new AddonResource($addon),
        ], 201);
    }

    public function update(AddonRequest $request, Addon $addon): JsonResponse
    {
        $addon->update($request->validated());

        return response()->json([
            'message' => 'Add-on berhasil diperbarui.',
            'addon' => new AddonResource($addon->fresh()),
        ]);
    }

    public function destroy(Addon $addon): JsonResponse
    {
        // Master yang pernah dipakai transaksi tidak dihapus secara fisik.
        $addon->update(['is_active' => false]);

        return response()->json([
            'message' => 'Add-on dinonaktifkan. Histori transaksi tetap dipertahankan.',
            'addon' => new AddonResource($addon->fresh()),
        ]);
    }

    public function updateStatus(Request $request, Addon $addon): JsonResponse
    {
        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $addon->update(['is_active' => $validated['is_active']]);

        return response()->json([
            'message' => $addon->is_active ? 'Add-on berhasil diaktifkan.' : 'Add-on berhasil dinonaktifkan.',
            'addon' => new AddonResource($addon->fresh()),
        ]);
    }
}
