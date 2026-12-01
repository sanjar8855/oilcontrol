<?php

namespace Tests\Feature\StaffApp;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MenuButtonCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_sets_users_bot_menu_button_to_staff_app(): void
    {
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => true, 'result' => true], 200)]);

        $this->artisan('telegram:users-menu-button')->assertExitCode(0);

        Http::assertSent(fn ($r) => str_contains($r->url(), '/bot222:test-users-bot-token/setChatMenuButton')
            && $r['menu_button']['type'] === 'web_app'
            && str_ends_with($r['menu_button']['web_app']['url'], '/staff'));
    }
}
