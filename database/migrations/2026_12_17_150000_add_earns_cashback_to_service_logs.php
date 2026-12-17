<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Mini app kassasida "Chegirma" yoqilsa, cashback foizi darhol chegirma sifatida
 * beriladi va bu servisdan (keyingi qarz to'lovlaridan ham) cashback yig'ilmaydi.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_logs', function (Blueprint $table) {
            $table->boolean('earns_cashback')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('service_logs', function (Blueprint $table) {
            $table->dropColumn('earns_cashback');
        });
    }
};
