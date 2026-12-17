<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Mijoz cashback'i: kompaniya foizi, mijoz balansi, kirim/chiqim tarixi,
 * "cashback" to'lov usuli va kompaniya sozlamalari uchun ruxsat.
 * Docs: docs/superpowers/specs/2026-12-17-client-cashback-design.md
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workshops', function (Blueprint $table) {
            $table->decimal('cashback_percent', 5, 2)->default(10);
        });

        Schema::table('clients', function (Blueprint $table) {
            $table->decimal('cashback_balance', 12, 2)->default(0);
        });

        Schema::create('client_cashback_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workshop_id')->constrained()->cascadeOnDelete();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_log_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('payment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 10); // earn | spend
            $table->decimal('amount', 12, 2); // earn: +, spend: −
            $table->string('notes')->nullable();
            $table->timestamps();

            $table->index(['client_id', 'created_at']);
        });

        if (Schema::getConnection()->getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE payments MODIFY COLUMN payment_method ENUM('cash', 'card', 'click', 'payme', 'transfer', 'other', 'cashback') NOT NULL DEFAULT 'cash'");
        }

        $permission = Permission::findOrCreate('workshop-settings.manage');
        foreach (['superadmin', 'director'] as $roleName) {
            Role::findOrCreate($roleName)->givePermissionTo($permission);
        }
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        Permission::where('name', 'workshop-settings.manage')->delete();
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        if (Schema::getConnection()->getDriverName() === 'mysql') {
            DB::statement("UPDATE payments SET payment_method = 'other' WHERE payment_method = 'cashback'");
            DB::statement("ALTER TABLE payments MODIFY COLUMN payment_method ENUM('cash', 'card', 'click', 'payme', 'transfer', 'other') NOT NULL DEFAULT 'cash'");
        }

        Schema::dropIfExists('client_cashback_transactions');
        Schema::table('clients', fn (Blueprint $table) => $table->dropColumn('cashback_balance'));
        Schema::table('workshops', fn (Blueprint $table) => $table->dropColumn('cashback_percent'));
    }
};
