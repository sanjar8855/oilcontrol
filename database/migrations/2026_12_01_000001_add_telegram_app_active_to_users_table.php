<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Xodimlar mini app'iga (/staff) avtomatik kirish bayrog'i. "Chiqish" faqat
 * shuni o'chiradi — telegram_chat_id (xabarnoma kanali) saqlanib qoladi.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('telegram_app_active')->default(false)->after('telegram_verified_at');
        });

        $this->backfill();
    }

    /** Saytda Telegram'ni allaqachon tasdiqlagan userlar ilovaga darhol kiradi. */
    public function backfill(): void
    {
        DB::table('users')
            ->whereNotNull('telegram_chat_id')
            ->whereNotNull('telegram_verified_at')
            ->update(['telegram_app_active' => true]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('telegram_app_active');
        });
    }
};
