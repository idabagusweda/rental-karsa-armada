<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.google.client_id' => 'test-google-client-id',
            'services.google.client_secret' => 'test-google-client-secret',
            'services.google.redirect' => 'http://localhost:8000/auth/google/callback',
            'services.frontend_url' => 'http://localhost:5173',
        ]);
    }

    public function test_google_redirect_route_starts_socialite_authorization_flow(): void
    {
        Socialite::fake('google');

        $response = $this->get('/auth/google/redirect?redirect=%2Fcheckout');

        $response->assertRedirect();
        $this->assertSame('/checkout', session('auth.google.redirect_to'));
    }

    public function test_new_verified_google_user_can_exchange_one_time_code_for_sanctum_token(): void
    {
        Socialite::fake('google', SocialiteUser::fake([
            'id' => 'google-user-1001',
            'name' => 'Google Customer',
            'email' => 'google.customer@example.test',
            'email_verified' => true,
        ]));

        $response = $this->withSession([
            'auth.google.redirect_to' => '/rentals',
        ])->get('/auth/google/callback');

        $response->assertRedirect();
        $location = $response->headers->get('Location');
        $this->assertStringStartsWith('http://localhost:5173/auth/google/callback?code=', $location);

        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);
        $code = $query['code'] ?? null;
        $this->assertIsString($code);

        $user = User::query()->where('email', 'google.customer@example.test')->firstOrFail();
        $this->assertSame('google-user-1001', $user->google_id);
        $this->assertSame('customer', $user->role);
        $this->assertNotNull($user->email_verified_at);

        $exchange = $this->postJson('/api/auth/google/exchange', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('redirect_to', '/rentals')
            ->assertJsonStructure(['token', 'user', 'redirect_to']);

        $this->assertNotEmpty($exchange->json('token'));

        // The one-time code cannot be replayed.
        $this->postJson('/api/auth/google/exchange', ['code' => $code])
            ->assertUnprocessable();
    }

    public function test_google_login_links_an_existing_email_without_changing_its_role_or_password(): void
    {
        $existingAdmin = User::factory()->create([
            'name' => 'Rental Karsa Admin',
            'email' => 'admin.google@example.test',
            'role' => 'admin',
            'password' => Hash::make('existing-admin-password'),
        ]);
        $originalPasswordHash = $existingAdmin->password;

        Socialite::fake('google', SocialiteUser::fake([
            'id' => 'google-admin-2002',
            'name' => 'Admin Google Profile',
            'email' => 'admin.google@example.test',
            'email_verified' => true,
        ]));

        $response = $this->get('/auth/google/callback');

        $response->assertRedirect();
        $existingAdmin->refresh();

        $this->assertSame('google-admin-2002', $existingAdmin->google_id);
        $this->assertSame('admin', $existingAdmin->role);
        $this->assertSame($originalPasswordHash, $existingAdmin->password);
        $this->assertDatabaseCount('users', 1);
    }

    public function test_google_account_with_unverified_email_is_not_created_or_linked(): void
    {
        Socialite::fake('google', SocialiteUser::fake([
            'id' => 'google-unverified-3003',
            'name' => 'Unverified Google User',
            'email' => 'unverified@example.test',
            'email_verified' => false,
        ]));

        $response = $this->get('/auth/google/callback');

        $response->assertRedirect('http://localhost:5173/login?google_error=email_unverified');
        $this->assertDatabaseMissing('users', [
            'email' => 'unverified@example.test',
        ]);
    }

    public function test_google_email_already_linked_to_another_google_identity_is_rejected(): void
    {
        User::factory()->create([
            'email' => 'linked@example.test',
            'google_id' => 'google-original-4004',
        ]);

        Socialite::fake('google', SocialiteUser::fake([
            'id' => 'google-different-identity-4005',
            'name' => 'Different Google Identity',
            'email' => 'linked@example.test',
            'email_verified' => true,
        ]));

        $response = $this->get('/auth/google/callback');

        $response->assertRedirect('http://localhost:5173/login?google_error=account_conflict');
        $this->assertDatabaseCount('users', 1);
    }
}
