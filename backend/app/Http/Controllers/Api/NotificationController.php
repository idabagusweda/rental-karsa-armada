<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NotificationResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Validator;

class NotificationController extends Controller
{
    /**
     * Menampilkan riwayat notifikasi milik pengguna yang login.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'category' => [
                'sometimes',
                'string',
                'in:transaction,payment,return,promo,offer,account',
            ],
            'read' => ['sometimes', 'boolean'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $notifications = $request->user()
            ->notifications()
            ->when(
                isset($validated['category']),
                fn ($query) => $query->where(
                    'data->category',
                    $validated['category']
                )
            )
            ->when(array_key_exists('read', $validated), function ($query) use ($request) {
                if ($request->boolean('read')) {
                    $query->whereNotNull('read_at');
                } else {
                    $query->whereNull('read_at');
                }
            }
            )
            ->latest()
            ->paginate($validated['per_page'] ?? 15)
            ->withQueryString();

        return NotificationResource::collection($notifications);
    }

    /**
     * Menghitung notifikasi yang belum dibaca.
     */
    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json([
            'unread_count' => $request->user()
                ->unreadNotifications()
                ->count(),
        ]);
    }

    /**
     * Menandai satu notifikasi sebagai sudah dibaca.
     */
    public function markAsRead(
        Request $request,
        string $id
    ): JsonResponse {
        $notification = $this->notificationForUser($request, $id);

        $notification->markAsRead();

        return response()->json([
            'message' => 'Notifikasi berhasil ditandai sudah dibaca.',
            'notification' => new NotificationResource($notification->fresh()),
        ]);
    }

    /**
     * Menandai semua notifikasi sebagai sudah dibaca.
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        $request->user()
            ->unreadNotifications()
            ->update(['read_at' => now()]);

        return response()->json([
            'message' => 'Semua notifikasi berhasil ditandai sudah dibaca.',
        ]);
    }

    /**
     * Menampilkan detail satu notifikasi milik pengguna yang login.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        return response()->json([
            'notification' => new NotificationResource(
                $this->notificationForUser($request, $id)
            ),
        ]);
    }

    /**
     * Menghapus satu notifikasi milik pengguna yang login.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $this->notificationForUser($request, $id)->delete();

        return response()->json([
            'message' => 'Notifikasi berhasil dihapus.',
        ]);
    }

    /**
     * Menghapus seluruh notifikasi milik pengguna yang login.
     */
    public function destroyAll(Request $request): JsonResponse
    {
        $request->user()->notifications()->delete();

        return response()->json([
            'message' => 'Semua notifikasi berhasil dihapus.',
        ]);
    }

    private function notificationForUser(Request $request, string $id): DatabaseNotification
    {
        Validator::make(['id' => $id], [
            'id' => ['required', 'uuid'],
        ])->validate();

        return $request->user()
            ->notifications()
            ->whereKey($id)
            ->firstOrFail();
    }
}
