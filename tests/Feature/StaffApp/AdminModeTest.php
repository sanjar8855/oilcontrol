<?php

namespace Tests\Feature\StaffApp;

use App\Models\User;
use App\Models\Workshop;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\Support\SignsTelegramInitData;
use Tests\TestCase;

/** Superadmin mini app'da istalgan ustaxona nomidan ishlay oladi (saytdagi /workshops/switch kabi). */
class AdminModeTest extends TestCase
{
    use RefreshDatabase, SignsTelegramInitData;

    private const TOKEN = '222:test-users-bot-token';

    private const APP = ['X-Staff-App' => '1'];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);
        Http::fake();
    }

    private function admin(array $attrs = []): User
    {
        $admin = User::factory()->create(['phone' => '+998900000009', 'password' => 'secret123', ...$attrs]);
        $admin->assignRole('superadmin');

        return $admin;
    }

    private function workshop(array $attrs = []): Workshop
    {
        $owner = User::factory()->create();
        $owner->assignRole('director');

        return Workshop::create(['user_id' => $owner->id, 'name' => 'Usta Ali', 'owner_name' => 'Ali', 'phone' => '', 'subscription_plan' => 'free', 'subscription_expires_at' => now()->addDays(10), 'is_active' => true, ...$attrs]);
    }

    private function init(int $tgId): string
    {
        return $this->signedInitData(self::TOKEN, $tgId);
    }

    public function test_superadmin_can_log_in_and_has_no_workshop_yet(): void
    {
        $admin = $this->admin();

        $this->postJson('/staff/auth/login', ['initData' => $this->init(901), 'phone' => '+998900000009', 'password' => 'secret123'])
            ->assertOk()
            ->assertJson(['authenticated' => true, 'admin' => true, 'workshop' => null]);

        $this->assertAuthenticatedAs($admin);
        $this->assertSame('901', $admin->fresh()->telegram_chat_id);
    }

    public function test_linked_superadmin_is_logged_in_automatically(): void
    {
        $admin = $this->admin(['telegram_chat_id' => '901', 'telegram_verified_at' => now(), 'telegram_app_active' => true]);

        $this->postJson('/staff/auth/telegram', ['initData' => $this->init(901)])
            ->assertOk()
            ->assertJson(['authenticated' => true, 'admin' => true]);

        $this->assertAuthenticatedAs($admin);
    }

    public function test_director_session_is_not_admin(): void
    {
        $workshop = $this->workshop();
        $director = $workshop->user;
        $director->forceFill(['telegram_chat_id' => '700', 'telegram_verified_at' => now(), 'telegram_app_active' => true])->save();

        $this->postJson('/staff/auth/telegram', ['initData' => $this->init(700)])
            ->assertOk()
            ->assertJson(['admin' => false]);
    }

    public function test_superadmin_picks_a_workshop_then_exits(): void
    {
        $admin = $this->admin(['telegram_chat_id' => '901', 'telegram_verified_at' => now(), 'telegram_app_active' => true]);
        $workshop = $this->workshop();

        $this->actingAs($admin)->get(route('workshops.switch.index'), self::APP)
            ->assertOk()
            ->assertJsonPath('props.workshops.0.id', $workshop->id);

        $this->post(route('workshops.switch', $workshop), [], self::APP)->assertOk();

        $this->postJson('/staff/auth/telegram', ['initData' => $this->init(901)])
            ->assertJson(['admin' => true, 'workshop' => ['id' => $workshop->id, 'name' => 'Usta Ali']]);

        $this->get(route('service-logs.index'), self::APP)->assertOk()->assertJsonPath('component', 'ServiceLogs/Index');

        $this->post(route('workshops.switch.exit'), [], self::APP)->assertOk();

        $this->postJson('/staff/auth/telegram', ['initData' => $this->init(901)])
            ->assertJson(['admin' => true, 'workshop' => null]);
    }

    public function test_superadmin_is_not_forced_into_a_workshops_onboarding(): void
    {
        $admin = $this->admin(['telegram_chat_id' => '901', 'telegram_verified_at' => now(), 'telegram_app_active' => true]);
        $workshop = $this->workshop(['onboarding_step' => 'products']);

        $this->actingAs($admin)->withSession(['active_workshop_id' => $workshop->id]);

        $this->postJson('/staff/auth/telegram', ['initData' => $this->init(901)])
            ->assertJson(['admin' => true, 'onboarding_step' => null]);

        $this->get(route('service-logs.index'), self::APP)->assertOk()->assertJsonPath('component', 'ServiceLogs/Index');
    }
}
