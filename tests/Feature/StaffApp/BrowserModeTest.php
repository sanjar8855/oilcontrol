<?php

namespace Tests\Feature\StaffApp;

use App\Models\User;
use App\Models\Workshop;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Mini app Telegram'dan tashqarida (Safari / PWA) — oddiy sessiya bilan ishlaydi. */
class BrowserModeTest extends TestCase
{
    use RefreshDatabase;

    private const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

    private const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

    private const DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);
        Http::fake();
    }

    private function director(): User
    {
        $user = User::factory()->create(['phone' => '+998901110000', 'password' => 'secret123']);
        $user->assignRole('director');
        Workshop::create(['user_id' => $user->id, 'name' => 'W', 'owner_name' => 'O', 'phone' => '', 'subscription_plan' => 'free', 'subscription_expires_at' => now()->addDays(10), 'is_active' => true]);

        return $user;
    }

    public function test_session_endpoint_reports_guest(): void
    {
        $this->postJson('/staff/auth/session')->assertOk()->assertJson(['authenticated' => false]);
    }

    public function test_session_endpoint_returns_payload_for_logged_in_user(): void
    {
        $user = $this->director();

        $this->actingAs($user)->postJson('/staff/auth/session')
            ->assertOk()
            ->assertJson(['authenticated' => true, 'user' => ['id' => $user->id]]);
    }

    public function test_login_without_telegram_logs_in_without_linking(): void
    {
        $user = $this->director();

        $this->postJson('/staff/auth/login', ['phone' => '+998901110000', 'password' => 'secret123'])
            ->assertOk()
            ->assertJson(['authenticated' => true]);

        $this->assertAuthenticatedAs($user);
        $this->assertNull($user->fresh()->telegram_chat_id);
    }

    public function test_login_with_a_forged_init_data_is_still_rejected(): void
    {
        $this->director();

        $this->postJson('/staff/auth/login', ['initData' => 'user=%7B%22id%22%3A1%7D&hash=bad', 'phone' => '+998901110000', 'password' => 'secret123'])
            ->assertStatus(401);
        $this->assertGuest();
    }

    public function test_register_without_telegram_creates_director(): void
    {
        $this->postJson('/staff/auth/register', [
            'name' => 'Vali', 'phone' => '+998901112233', 'password' => 'password', 'password_confirmation' => 'password',
        ])->assertOk()->assertJson(['authenticated' => true]);

        $user = User::where('phone', '+998901112233')->firstOrFail();
        $this->assertTrue($user->isDirector());
        $this->assertNull($user->telegram_chat_id);
        $this->assertAuthenticatedAs($user);
    }

    public function test_mobile_browser_is_sent_to_the_app_from_login_and_dashboard(): void
    {
        $this->get('/login', ['User-Agent' => self::IPHONE])->assertRedirect('/staff');
        $this->get('/register', ['User-Agent' => self::ANDROID])->assertRedirect('/staff');
        $this->actingAs($this->director())->get('/dashboard', ['User-Agent' => self::IPHONE])->assertRedirect('/staff');
    }

    public function test_desktop_browser_keeps_the_website(): void
    {
        $this->get('/login', ['User-Agent' => self::DESKTOP])->assertOk();
    }

    public function test_inertia_and_app_requests_are_never_redirected(): void
    {
        $user = $this->director();

        // Inertia ichki navigatsiyasi (sayt allaqachon ochiq) — /staff ga yo'naltirilmaydi
        $inertia = $this->actingAs($user)->get('/dashboard', ['User-Agent' => self::IPHONE, 'X-Inertia' => 'true']);
        $this->assertNotSame(302, $inertia->status());
        $this->actingAs($user)->get('/dashboard', ['User-Agent' => self::IPHONE, 'X-Staff-App' => '1'])->assertOk();
    }

    public function test_full_site_choice_is_remembered_and_cleared_by_opening_the_app(): void
    {
        $this->get('/staff/desktop')->assertRedirect('/dashboard')->assertCookie('desktop_site', '1');

        $this->withCookie('desktop_site', '1')->get('/login', ['User-Agent' => self::IPHONE])->assertOk();

        $this->withoutVite();
        $this->get('/staff')->assertOk()->assertCookieExpired('desktop_site');
    }

    public function test_staff_page_is_installable_as_pwa(): void
    {
        $this->withoutVite();

        $this->get('/staff')->assertOk()
            ->assertSee('rel="manifest"', false)
            ->assertSee('apple-touch-icon', false)
            ->assertSee('apple-mobile-web-app-capable', false);

        $this->assertFileExists(public_path('manifest.webmanifest'));
        $manifest = json_decode(file_get_contents(public_path('manifest.webmanifest')), true);
        $this->assertSame('/staff', $manifest['start_url']);
        $this->assertSame('standalone', $manifest['display']);
        foreach ($manifest['icons'] as $icon) {
            $this->assertFileExists(public_path(ltrim($icon['src'], '/')));
        }
    }
}
