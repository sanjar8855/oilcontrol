<?php

namespace App\Console\Commands;

use App\Models\Product;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class SyncProductCarModels extends Command
{
    protected $signature = 'global-catalog:sync-car-models {--workshop= : Faqat shu workshop ID si uchun}';

    protected $description = 'Global mahsulotlarning moshina bog\'lanishlarini kompaniyalardagi nusxalariga (car_model_products) ko\'chiradi. Qo\'shimcha qiladi, qayta ishga tushirish xavfsiz.';

    public function handle(): int
    {
        $products = 0;
        $links = 0;

        DB::transaction(function () use (&$products, &$links) {
            Product::whereNotNull('global_product_id')
                ->when($this->option('workshop'), fn ($q, $id) => $q->where('workshop_id', $id))
                ->chunkById(100, function ($chunk) use (&$products, &$links) {
                    foreach ($chunk as $product) {
                        $count = $product->syncCarModelsFromGlobal();
                        if ($count > 0) {
                            $products++;
                            $links += $count;
                        }
                    }
                });
        });

        $this->info("✅ {$products} ta mahsulotga {$links} ta moshina bog'lanishi ko'chirildi.");

        return self::SUCCESS;
    }
}
