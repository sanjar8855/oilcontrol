<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Moy litrda sotiladi (3.75 L, 4.5 L) — avval ustunlar integer edi va
 * MySQL 3.75 ni jimgina 4 ga yaxlitlab yozardi. Endi ombor qoldig'i,
 * servisdagi miqdor va ombor tranzaksiyalari kasr sonni saqlaydi.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->decimal('stock_quantity', 12, 2)->default(0)->change();
            $table->decimal('min_stock_level', 12, 2)->default(0)->change();
        });

        Schema::table('service_log_product', function (Blueprint $table) {
            $table->decimal('quantity', 12, 2)->default(1)->change();
        });

        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->decimal('quantity', 12, 2)->change();
            $table->decimal('quantity_before', 12, 2)->default(0)->change();
            $table->decimal('quantity_after', 12, 2)->default(0)->change();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->integer('stock_quantity')->default(0)->change();
            $table->integer('min_stock_level')->default(0)->change();
        });

        Schema::table('service_log_product', function (Blueprint $table) {
            $table->integer('quantity')->default(1)->change();
        });

        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->integer('quantity')->change();
            $table->integer('quantity_before')->default(0)->change();
            $table->integer('quantity_after')->default(0)->change();
        });
    }
};
