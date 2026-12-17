<?php

namespace App\Console\Commands;

use App\Models\Category;
use App\Models\GlobalProduct;
use App\Models\Product;
use App\Services\GlobalProductSync;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class SyncWorkshopProducts extends Command
{
    protected $signature = 'global-catalog:sync-products {--workshop= : Faqat shu workshop ID si uchun} {--dry-run : Faqat ko\'rsatadi, saqlamaydi}';

    protected $description = 'Kompaniyalardagi mahsulot nusxalarini global katalog bilan sinxronlaydi (nomi, birligi, SKU, kategoriya) va XATO brendi nusxalarini olib tashlaydi.';

    public function handle(GlobalProductSync $sync): int
    {
        $dry = (bool) $this->option('dry-run');
        $xato = $sync->xatoBrandIds();
        $stats = ['updated' => 0, 'deleted' => 0, 'deactivated' => 0, 'categories_removed' => 0];

        DB::beginTransaction();
        $products = Product::whereNotNull('global_product_id')
            ->when($this->option('workshop'), fn ($q, $id) => $q->where('workshop_id', $id))
            ->get();
        $globals = GlobalProduct::with('globalCategory')->whereIn('id', $products->pluck('global_product_id'))->get()->keyBy('id');
        $touchedCategories = $products->pluck('category_id')->filter()->unique();

        foreach ($products as $product) {
            $global = $globals->get($product->global_product_id);
            if (! $global) {
                continue;
            }

            if (in_array($global->brand_id, $xato, true)) {
                if ($sync->isReferenced($product->id)) {
                    if ($product->is_active) {
                        $product->update(['is_active' => false]);
                        $stats['deactivated']++;
                        $this->line("  o'chirildi (faolsiz): #{$product->id} {$product->name}");
                    }
                } else {
                    DB::table('car_model_products')->where('product_id', $product->id)->delete();
                    $product->delete();
                    $stats['deleted']++;
                }
                continue;
            }

            $changed = $sync->applyToCopy($product, $global);
            if ($changed) {
                $stats['updated']++;
                foreach ($changed as $field => [$from, $to]) {
                    $this->line("  #{$product->id} {$field}: '{$from}' → '{$to}'");
                }
            }
        }

        // Faqat shu sinxron natijasida bo'shab qolgan kategoriyalar o'chiriladi
        foreach (Category::whereIn('id', $touchedCategories)->withCount('products')->get() as $category) {
            if ($category->products_count === 0) {
                $category->delete();
                $stats['categories_removed']++;
            }
        }

        $dry ? DB::rollBack() : DB::commit();

        $this->info(($dry ? '[DRY-RUN] ' : '') . "Yangilandi: {$stats['updated']}, XATO o'chirildi: {$stats['deleted']}, faolsizlantirildi: {$stats['deactivated']}, bo'sh kategoriya o'chirildi: {$stats['categories_removed']}");

        return self::SUCCESS;
    }
}
