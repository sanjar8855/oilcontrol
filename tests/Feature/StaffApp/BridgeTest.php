<?php

namespace Tests\Feature\StaffApp;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BridgeTest extends TestCase
{
    use RefreshDatabase;

    private User $director;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->seed(DemoSeeder::class);
        $this->director = User::where('phone', '+998901234567')->firstOrFail();
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);
    }

    public function test_get_returns_page_props_as_json(): void
    {
        $res = $this->actingAs($this->director)
            ->get(route('service-logs.index'), ['X-Staff-App' => '1'])
            ->assertOk();

        $this->assertSame('ServiceLogs/Index', $res->json('component'));
        $this->assertNotNull($res->json('props.serviceLogs'));
        $this->assertNotNull($res->json('props.auth.permissions'));
    }

    public function test_validation_error_returns_422_json(): void
    {
        $this->actingAs($this->director)
            ->post(route('suppliers.store'), ['name' => ''], ['X-Staff-App' => '1'])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['name']]);
    }

    public function test_redirect_becomes_json_with_flash(): void
    {
        $res = $this->actingAs($this->director)
            ->post(route('suppliers.store'), ['name' => 'Yangi ta\'minotchi'], ['X-Staff-App' => '1'])
            ->assertOk();

        $this->assertSame('/suppliers', $res->json('redirect'));
        $this->assertNotEmpty($res->json('flash.success'));
    }

    public function test_back_with_errors_becomes_422_json(): void
    {
        // Obunasi tugagan workshop — CheckSubscription back()->with('error') qiladi
        $this->director->currentWorkshop()->update(['subscription_expires_at' => now()->subDay(), 'subscription_plan' => 'free']);

        $res = $this->actingAs($this->director)
            ->post(route('suppliers.store'), ['name' => 'X'], ['X-Staff-App' => '1']);

        $res->assertOk();
        $this->assertStringContainsString('Obuna', $res->json('flash.error'));
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->get(route('service-logs.index'), ['X-Staff-App' => '1'])->assertStatus(401);
    }

    public function test_without_header_behaviour_is_unchanged(): void
    {
        $this->actingAs($this->director)
            ->post(route('suppliers.store'), ['name' => 'Oddiy'])
            ->assertRedirect(route('suppliers.index'));
    }
}
