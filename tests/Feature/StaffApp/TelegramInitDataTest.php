<?php

namespace Tests\Feature\StaffApp;

use App\Support\TelegramInitData;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\SignsTelegramInitData;
use Tests\TestCase;

class TelegramInitDataTest extends TestCase
{
    use RefreshDatabase, SignsTelegramInitData;

    public function test_valid_signature_returns_user(): void
    {
        $data = $this->signedInitData('222:tok', 555);

        $this->assertSame('555', TelegramInitData::verify($data, '222:tok')['id']);
    }

    public function test_wrong_token_returns_null(): void
    {
        $this->assertNull(TelegramInitData::verify($this->signedInitData('222:tok', 555), '111:other'));
    }

    public function test_expired_auth_date_returns_null(): void
    {
        $data = $this->signedInitData('222:tok', 555, time() - 90000);

        $this->assertNull(TelegramInitData::verify($data, '222:tok'));
    }

    public function test_missing_token_returns_null(): void
    {
        $this->assertNull(TelegramInitData::verify($this->signedInitData('222:tok', 555), null));
    }

    public function test_migration_activates_already_verified_users(): void
    {
        $verified = \App\Models\User::factory()->create(['telegram_chat_id' => '100', 'telegram_verified_at' => now()]);
        $plain = \App\Models\User::factory()->create();
        DB::table('users')->update(['telegram_app_active' => false]);

        $migration = require database_path('migrations/2026_12_01_000001_add_telegram_app_active_to_users_table.php');
        $migration->backfill();

        $this->assertTrue((bool) $verified->fresh()->telegram_app_active);
        $this->assertFalse((bool) $plain->fresh()->telegram_app_active);
    }
}
