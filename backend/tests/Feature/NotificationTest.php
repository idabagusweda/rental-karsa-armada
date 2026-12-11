<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\RentalNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_notification_endpoints_require_authentication(): void
    {
        $this->getJson('/api/notifications')->assertUnauthorized();
        $this->getJson('/api/notifications/unread-count')->assertUnauthorized();
        $this->patchJson('/api/notifications/read-all')->assertUnauthorized();
        $this->deleteJson('/api/notifications')->assertUnauthorized();
    }

    public function test_user_can_list_filter_and_count_only_their_notifications(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $unread = $this->notify($user, 'payment', 'Menunggu Verifikasi');
        $read = $this->notify($user, 'transaction', 'Rental Dibuat');
        $read->markAsRead();
        $this->notify($otherUser, 'payment', 'Milik Pengguna Lain');
        Sanctum::actingAs($user);

        $this->getJson('/api/notifications?category=payment&read=0&per_page=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $unread->id)
            ->assertJsonPath('data.0.category', 'payment')
            ->assertJsonPath('data.0.title', 'Menunggu Verifikasi')
            ->assertJsonMissingPath('data.0.notifiable_id')
            ->assertJsonPath('meta.per_page', 1);

        $this->getJson('/api/notifications?read=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $read->id);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('unread_count', 1);
    }

    public function test_user_can_view_mark_and_delete_only_their_own_notification(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $notification = $this->notify($user, 'transaction', 'Rental Dibuat');
        $otherNotification = $this->notify($otherUser, 'payment', 'Rahasia');
        Sanctum::actingAs($user);

        $this->getJson("/api/notifications/{$notification->id}")
            ->assertOk()
            ->assertJsonPath('notification.id', $notification->id);

        $this->patchJson("/api/notifications/{$notification->id}/read")
            ->assertOk()
            ->assertJsonPath('notification.id', $notification->id)
            ->assertJsonPath('notification.read_at', fn ($value) => $value !== null);

        $this->getJson("/api/notifications/{$otherNotification->id}")->assertNotFound();
        $this->patchJson("/api/notifications/{$otherNotification->id}/read")->assertNotFound();
        $this->deleteJson("/api/notifications/{$otherNotification->id}")->assertNotFound();

        $this->deleteJson("/api/notifications/{$notification->id}")->assertOk();
        $this->assertDatabaseMissing('notifications', ['id' => $notification->id]);
        $this->assertDatabaseHas('notifications', ['id' => $otherNotification->id]);
    }

    public function test_user_can_mark_all_and_delete_all_their_notifications(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $this->notify($user, 'payment', 'Satu');
        $this->notify($user, 'return', 'Dua');
        $otherNotification = $this->notify($otherUser, 'account', 'Tiga');
        Sanctum::actingAs($user);

        $this->patchJson('/api/notifications/read-all')->assertOk();
        $this->assertSame(0, $user->fresh()->unreadNotifications()->count());

        $this->deleteJson('/api/notifications')->assertOk();
        $this->assertSame(0, $user->fresh()->notifications()->count());
        $this->assertDatabaseHas('notifications', ['id' => $otherNotification->id]);
    }

    public function test_notification_id_and_filters_are_validated(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/notifications?category=invalid&read=not-a-boolean&per_page=51')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['category', 'read', 'per_page']);

        $this->getJson('/api/notifications/not-a-uuid')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('id');
    }

    private function notify(User $user, string $category, string $title)
    {
        $user->notify(new RentalNotification(
            category: $category,
            title: $title,
            message: 'Pesan notifikasi.',
            actionUrl: '/rentals/1',
            metadata: ['rental_id' => 1],
        ));

        return $user->notifications()
            ->where('data->title', $title)
            ->firstOrFail();
    }
}
