<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

/**
 * Tizim so'mda ishlaydi: global katalogdagi dollar tavsiya narxlarni bir marta
 * so'mga o'giradi (O'zR Markaziy banki kursi 05.12.2026: 1 $ = 12 084.47 so'm,
 * 100 so'mga yaxlitlanadi). Asl dollar qiymatlar zaxira faylga yoziladi —
 * down() shu fayldan qaytaradi.
 */
return new class extends Migration
{
    private const RATE = 12084.47;

    private function backupPath(): string
    {
        return storage_path('app/backups/global_products_usd_prices_2026_12_06.json');
    }

    public function up(): void
    {
        $rows = DB::table('global_products')
            ->where('currency', 'USD')
            ->get(['id', 'recommended_price', 'currency']);

        if ($rows->isEmpty()) {
            return;
        }

        File::ensureDirectoryExists(dirname($this->backupPath()));
        File::put($this->backupPath(), $rows->toJson(JSON_PRETTY_PRINT));

        DB::table('global_products')
            ->where('currency', 'USD')
            ->update([
                'recommended_price' => DB::raw('ROUND(recommended_price * '.self::RATE.' / 100) * 100'),
                'currency' => 'UZS',
            ]);
    }

    public function down(): void
    {
        if (! File::exists($this->backupPath())) {
            return;
        }

        foreach (json_decode(File::get($this->backupPath()), true) as $row) {
            DB::table('global_products')->where('id', $row['id'])->update([
                'recommended_price' => $row['recommended_price'],
                'currency' => $row['currency'],
            ]);
        }
    }
};
