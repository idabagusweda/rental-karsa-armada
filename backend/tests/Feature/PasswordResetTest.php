<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword as ResetPasswordNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_password_returns_the_same_message_for_unknown_emails(): void
    {
        User::factory()->create(['email' => 'known@example.test']);

        $known = $this->postJson('/api/auth/password/forgot', [
            'email' => 'known@example.test',
        ])->assertOk();

        $unknown = $this->postJson('/api/auth/password/forgot', [
            'email' => 'missing@example.test',
        ])->assertOk();

        $this->assertSame($known->json('message'), $unknown->json('message'));
    }

    public function test_reset_link_points_at_the_spa_and_targets_the_user(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'reset@example.test']);

        $this->postJson('/api/auth/password/forgot', [
            'email' => 'reset@example.test',
        ])->assertOk();

        Notification::assertSentTo($user, ResetPasswordNotification::class, function ($notification) use ($user) {
            $mail = $notification->toMail($user);
            $url = $mail->resetUrl ?? null;

            return is_string($url)
                && str_contains($url, '/reset-password')
                && str_contains($url, urlencode('reset@example.test'));
        });
    }

    public function test_reset_password_changes_the_password_and_revokes_existing_tokens(): void
    {
        $user = User::factory()->create([
            'email' => 'rotate@example.test',
            'password' => 'OldPassword123!',
        ]);
        $oldToken = $user->createToken('api-token')->plainTextToken;
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/auth/password/reset', [
            'token' => $token,
            'email' => 'rotate@example.test',
            'password' => 'NewPassword123!',
            'password_confirmation' => 'NewPassword123!',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPassword123!', $user->fresh()->password));
        $this->assertSame(0, $user->tokens()->count());

        // No actingAs here: the assertion is that the old bearer token alone
        // no longer authenticates after the password was rotated.
        $this->withHeader('Authorization', "Bearer {$oldToken}")
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_reset_password_rejects_an_invalid_token(): void
    {
        User::factory()->create(['email' => 'bad-token@example.test']);

        $this->postJson('/api/auth/password/reset', [
            'token' => 'not-a-real-token',
            'email' => 'bad-token@example.test',
            'password' => 'NewPassword123!',
            'password_confirmation' => 'NewPassword123!',
        ])->assertUnprocessable();
    }
}
