<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthEmailLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_register_with_a_non_seeded_email_and_login(): void
    {
        $email = 'new.customer@example.net';
        $password = 'StrongPass123!';

        $registration = $this->postJson('/api/auth/register', [
            'name' => 'New Customer',
            'email' => $email,
            'password' => $password,
            'password_confirmation' => $password,
        ])->assertCreated()
            ->assertJsonPath('user.email', $email)
            ->assertJsonStructure(['user', 'token']);

        $user = User::query()->where('email', $email)->firstOrFail();
        $this->assertTrue(Hash::check($password, $user->password));

        $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => $password,
        ])->assertOk()
            ->assertJsonPath('user.email', $email)
            ->assertJsonStructure(['user', 'token']);

        $this->assertNotEmpty($registration->json('token'));
    }

    public function test_login_rejects_a_wrong_password_for_a_non_seeded_email(): void
    {
        User::factory()->create([
            'email' => 'existing.customer@example.net',
            'password' => 'CorrectPass123!',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => 'existing.customer@example.net',
            'password' => 'WrongPass123!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }
}
