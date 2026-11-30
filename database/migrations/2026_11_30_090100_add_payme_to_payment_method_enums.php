<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Kassada Payme ham qabul qilinadi (React POS: naqd / karta-terminal / Click / Payme).
 * SQLite ENUM'ni CHECK bilan emulyatsiya qiladi — ALTER faqat MySQL'da.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::getConnection()->getDriverName() !== 'mysql') {
            // SQLite'da ENUM = CHECK constraint: uni oddiy string'ga aylantiramiz,
            // aks holda 'click'/'payme' yozishda constraint xatosi chiqadi.
            foreach (['payments', 'salaries'] as $tableName) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->string('payment_method', 20)->default('cash')->change();
                });
            }

            return;
        }

        DB::statement("ALTER TABLE payments MODIFY COLUMN payment_method ENUM('cash', 'card', 'click', 'payme', 'transfer', 'other') NOT NULL DEFAULT 'cash'");
        DB::statement("ALTER TABLE salaries MODIFY COLUMN payment_method ENUM('cash', 'card', 'click', 'payme', 'transfer', 'other') NOT NULL DEFAULT 'cash'");
    }

    public function down(): void
    {
        if (Schema::getConnection()->getDriverName() !== 'mysql') {
            return;
        }

        DB::statement("UPDATE payments SET payment_method = 'other' WHERE payment_method = 'payme'");
        DB::statement("UPDATE salaries SET payment_method = 'other' WHERE payment_method IN ('payme', 'click')");
        DB::statement("ALTER TABLE payments MODIFY COLUMN payment_method ENUM('cash', 'card', 'click', 'transfer', 'other') NOT NULL DEFAULT 'cash'");
        DB::statement("ALTER TABLE salaries MODIFY COLUMN payment_method ENUM('cash', 'card', 'transfer', 'other') NOT NULL DEFAULT 'cash'");
    }
};
