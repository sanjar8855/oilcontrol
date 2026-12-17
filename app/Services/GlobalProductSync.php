<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Category;
use App\Models\GlobalProduct;
use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Kompaniyalardagi mahsulot nusxalarini global katalog bilan bir xil holatda ushlaydi:
 * nomi, o'lchov birligi, SKU, shtrix-kod va kategoriya globaldan olinadi.
 * XATO brendidagi global mahsulotlarning nusxalari kompaniyalarda turmaydi.
 */
class GlobalProductSync
{
    /** Bir kompaniya mahsulotiga global ma'lumotni qo'llaydi. O'zgargan maydonlar ro'yxatini qaytaradi. */
    public function applyToCopy(Product $product, GlobalProduct $global, bool $save = true): array
    {
        $attrs = [
            'name' => $global->name,
            'unit' => $global->unit,
            'category_id' => $this->localCategoryId($product->workshop_id, $global),
        ];
        // Globalda bo'sh bo'lsa, kompaniya kiritgan SKU/shtrix-kod saqlanadi
        if (filled($global->sku)) $attrs['sku'] = $global->sku;
        if (filled($global->barcode)) $attrs['barcode'] = $global->barcode;

        $changed = [];
        foreach ($attrs as $key => $value) {
            if ((string) $product->{$key} !== (string) $value) {
                $changed[$key] = [$product->{$key}, $value];
                $product->{$key} = $value;
            }
        }
        if ($changed && $save) {
            $product->save();
        }

        return $changed;
    }

    /**
     * Global mahsulot tahrirlanganda nusxalariga o'tkazadi — faqat kompaniya o'zi
     * o'zgartirmagan maydonlar (qiymati eski global qiymatiga teng bo'lganlar).
     *
     * @param  array<string, mixed>  $old  tahrirdan oldingi global atributlar
     */
    public function pushChanges(GlobalProduct $global, array $old): int
    {
        $global->loadMissing('globalCategory');
        $oldCategoryName = isset($old['global_category_id'])
            ? \App\Models\GlobalCategory::find($old['global_category_id'])?->name
            : null;
        $updated = 0;

        foreach (Product::with('category')->where('global_product_id', $global->id)->get() as $product) {
            $dirty = false;
            foreach (['name', 'unit', 'sku', 'barcode'] as $field) {
                if ((string) ($old[$field] ?? '') !== (string) $global->{$field}
                    && (string) $product->{$field} === (string) ($old[$field] ?? '')
                    && ($field === 'name' || $field === 'unit' || filled($global->{$field}))) {
                    $product->{$field} = $global->{$field};
                    $dirty = true;
                }
            }
            if (($old['global_category_id'] ?? null) != $global->global_category_id
                && $product->category?->name === $oldCategoryName) {
                $product->category_id = $this->localCategoryId($product->workshop_id, $global);
                $dirty = true;
            }
            if ($dirty) {
                $product->save();
                $updated++;
            }
        }

        return $updated;
    }

    /** Mahsulotga boshqa jadvallardan havola bormi (servis, ombor harakati, inventarizatsiya). */
    public function isReferenced(int $productId): bool
    {
        foreach (['service_log_product', 'stock_movements', 'inventory_items', 'inventory_transactions'] as $table) {
            if (DB::table($table)->where('product_id', $productId)->exists()) {
                return true;
            }
        }

        return false;
    }

    public function xatoBrandIds(): array
    {
        return Brand::where('name', GlobalProduct::XATO_BRAND)->pluck('id')->all();
    }

    private function localCategoryId(int $workshopId, GlobalProduct $global): ?int
    {
        $name = $global->globalCategory?->name;
        if (! $name) {
            return null;
        }

        return Category::firstOrCreate(
            ['workshop_id' => $workshopId, 'name' => $name, 'type' => 'product'],
            ['slug' => Str::slug($name), 'is_active' => true]
        )->id;
    }
}
