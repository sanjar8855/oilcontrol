<?php

namespace App\Services;

use App\Models\GlobalCategory;
use App\Models\GlobalProduct;
use Illuminate\Database\Eloquent\Builder;

class GlobalProductMatcher
{
    /**
     * Berilgan mahsulot ma'lumotlariga mos GlobalProduct'ni topadi yoki
     * topilmasa yangisini yaratadi. Avval barcode, keyin SKU, keyin
     * normallashtirilgan (trim+lowercase) nom bo'yicha aniq moslik
     * qidiriladi — amaliyotda moy almashtirish shahobchalari barcode/SKU
     * kiritmasligi mumkin, shu sabab nom asosiy mezon bo'lib qoladi.
     */
    public function findOrCreateFor(array $data): GlobalProduct
    {
        $barcode = trim((string) ($data['barcode'] ?? ''));
        if ($barcode !== '') {
            $match = GlobalProduct::where('barcode', $barcode)->first();
            if ($match) {
                return $match;
            }
        }

        $sku = trim((string) ($data['sku'] ?? ''));
        if ($sku !== '') {
            $match = GlobalProduct::where('sku', $sku)->first();
            if ($match) {
                return $match;
            }
        }

        $normalizedName = $this->normalizeName($data['name']);
        $match = GlobalProduct::whereRaw('LOWER(TRIM(name)) = ?', [$normalizedName])->first();
        if ($match) {
            return $match;
        }

        return GlobalProduct::create([
            'global_category_id' => $this->resolveCategoryId($data['category_name'] ?? null),
            'name' => $data['name'],
            'sku' => $data['sku'] ?? null,
            'description' => $data['description'] ?? null,
            'unit' => $data['unit'],
            'barcode' => $data['barcode'] ?? null,
            'is_active' => true,
        ]);
    }

    private function normalizeName(string $name): string
    {
        return mb_strtolower(trim($name));
    }

    private function resolveCategoryId(?string $categoryName): ?int
    {
        $categoryName = trim((string) $categoryName);

        if ($categoryName === '') {
            return null;
        }

        return GlobalCategory::firstOrCreate(['name' => $categoryName])->id;
    }

    /**
     * Umumiy katalogdagi aktiv mahsulotlar bo'yicha (nomi/SKU) qidiruv
     * so'rovini quradi. `ProductController::catalog()` va
     * `OnboardingController::products()` ikkalasi ham shundan foydalanadi.
     */
    public function catalogQuery(?string $search, int|string|null $categoryId = null, int|string|null $brandId = null): Builder
    {
        // XATO brendidagi yozuvlar kompaniyalarga ko'rsatilmaydi va qo'shilmaydi
        $query = GlobalProduct::with(['globalCategory', 'brand'])->where('is_active', true)->withoutXato();

        self::applyFilter($query, 'global_category_id', $categoryId);
        self::applyFilter($query, 'brand_id', $brandId);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        return $query->orderBy('name');
    }

    /**
     * Kategoriya/brend filtri: raqam — shu id, "none" — bog'lanmaganlar
     * (kategoriyasiz/brendsiz), bo'sh — filtr yo'q.
     */
    public static function applyFilter(Builder $query, string $column, int|string|null $value): void
    {
        if ($value === 'none') {
            $query->whereNull($column);
        } elseif ($value !== null && $value !== '' && is_numeric($value)) {
            $query->where($column, (int) $value);
        }
    }
}
