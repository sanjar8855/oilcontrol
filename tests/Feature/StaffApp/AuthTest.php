<?php

namespace Tests\Feature\StaffApp;

use App\Models\User;
use App\Models\Workshop;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\Support\SignsTelegramInitData;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase, SignsTelegramInitData;

    private const TOKEN = '222:test-users-bot-token';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);
        Http::fake();
    }

    private function director(array $attrs = []): User
    {
        $user = User::factory()->create(['phone' => '+998901110000', 'password' => 'secret123', ...$attrs]);
        $user->assignRole('director');
        Workshop::create(['user_id' => $user->id, 'name' => 'W', 'owner_name' => 'O', 'phone' => '', 'subscription_plan' => 'free', 'subscription_expires_at' => now()->addDays(10), 'is_active' => true]);

        return $user;
    }

    private function init(int $tgId): string
    {
        return $this->signedInitData(self::TOKEN, $tgId);
    }

    public function test_bad_signature_is_rejected(): void
    {
        $this->postJson('/staff/auth/telegram', ['initData' => $this->signedInitData('111:wrong', 5)])->assertStatus(401);
    }

    public function test_linked_active_user_is_logged_in_automatically(): void
    {
        $user = $this->director(['telegram_chat_id' => '700', 'telegram_verified_at' => now(), 'telegram_app_active' => true]);

        $this->postJson('/staff/auth/telegram', ['initData' => $this->init(700)])
            ->assertOk()
            ->assertJson(['authenticated' => true, 'user' => ['id' => $user->id]])
            ->assertJsonStructure(['permissions', 'workshop', 'subscription', 'onboarding_step', 'locale', 'translations']);

        $this->assertAuthenticatedAs($user);
    }

    public function test_inactive_link_is_not_logged_in(): void
    {
        $this->director(['telegram_chat_id' => '700', 'telegram_verified_at' => now(), 'telegram_app_active' => false]);

        $this->postJson('/staff/auth/telegram', ['initData' => $this->init(700)])
            ->assertOk()->assertJson(['authenticated' => false]);
        $this->assertGuest();
    }

    public function test_session_of_other_user_is_dropped(): void
    {
        $other = $this->director(['phone' => '+998900000001']);

        $this->actingAs($other)->postJson('/staff/auth/telegram', ['initData' => $this->init(701)])
            ->assertJson(['authenticated' => false]);
        $this->assertGuest();
    }

    public function test_login_links_telegram_account(): void
    {
        $user = $this->director();

        $this->postJson('/staff/auth/login', ['initData' => $this->init(800), 'phone' => '+998901110000', 'password' => 'secret123'])
            ->assertOk()->assertJson(['authenticated' => true]);

        $user->refresh();
        $this->assertSame('800', $user->telegram_chat_id);
        $this->assertNotNull($user->telegram_verified_at);
        $this->assertTrue($user->telegram_app_active);
        $this->assertAuthenticatedAs($user);
    }

    public function test_wrong_password_returns_422(): void
    {
        $this->director();

        $this->postJson('/staff/auth/login', ['initData' => $this->init(800), 'phone' => '+998901110000', 'password' => 'nope'])
            ->assertStatus(422)->assertJsonValidationErrors('phone');
    }

    public function test_login_replaces_previous_telegram_and_notifies_old_chat(): void
    {
        $user = $this->director(['telegram_chat_id' => '111', 'telegram_verified_at' => now(), 'telegram_app_active' => true]);
        $holder = $this->director(['phone' => '+998900000002', 'telegram_chat_id' => '900', 'telegram_verified_at' => now(), 'telegram_app_active' => true]);

        $this->postJson('/staff/auth/login', ['initData' => $this->init(900), 'phone' => '+998901110000', 'password' => 'secret123'])->assertOk();

        $this->assertSame('900', $user->fresh()->telegram_chat_id);
        $this->assertNull($holder->fresh()->telegram_chat_id);
        $this->assertFalse($holder->fresh()->telegram_app_active);
        Http::assertSent(fn ($r) => str_contains($r->url(), '/sendMessage') && $r['chat_id'] === '111');
    }

    public function test_superadmin_cannot_use_app(): void
    {
        $admin = User::factory()->create(['phone' => '+998900000009', 'password' => 'secret123']);
        $admin->assignRole('superadmin');

        $this->postJson('/staff/auth/login', ['initData' => $this->init(901), 'phone' => '+998900000009', 'password' => 'secret123'])
            ->assertStatus(403)->assertJson(['reason' => 'superadmin']);
        $this->assertGuest();
        $this->assertNull($admin->fresh()->telegram_chat_id);
    }

    public function test_register_creates_verified_director_with_workshop(): void
    {
        $this->postJson('/staff/auth/register', [
            'initData' => $this->init(950), 'name' => 'Ali', 'phone' => '+998901119999',
            'password' => 'password', 'password_confirmation' => 'password',
        ])->assertOk()->assertJson(['authenticated' => true, 'onboarding_step' => 'products']);

        $user = User::where('phone', '+998901119999')->firstOrFail();
        $this->assertTrue($user->isDirector());
        $this->assertSame('950', $user->telegram_chat_id);
        $this->assertNotNull($user->telegram_verified_at);
        $this->assertTrue($user->telegram_app_active);
        $this->assertNotNull($user->workshop);
    }

    public function test_logout_keeps_notification_channel(): void
    {
        $user = $this->director(['telegram_chat_id' => '700', 'telegram_verified_at' => now(), 'telegram_app_active' => true]);

        $this->actingAs($user)->postJson('/staff/auth/logout')->assertOk();

        $user->refresh();
        $this->assertSame('700', $user->telegram_chat_id);
        $this->assertFalse($user->telegram_app_active);
        $this->assertGuest();
    }

    public function test_staff_page_renders(): void
    {
        $this->withoutVite();
        $this->get('/staff')->assertOk()->assertSee('staffapp', false);
    }
}
