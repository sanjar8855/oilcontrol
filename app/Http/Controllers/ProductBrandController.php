<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\GlobalProduct;
use App\Models\Product;
use App\Models\User;
use App\Services\StockMovementService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kompaniya "Brendlar" sahifasi: kompaniya qaysi brend mahsulotlarini olgan bo'lsa shular,
 * brend ichida barcha mahsulotlar va ommaviy tan narx / sotuv narx / qoldiq kiritish.
 * Brend mahsulotning global katalogdagi nusxasi orqali aniqlanadi.
 */
class ProductBrandController extends Controller
{
    /** Joriy kompaniya (va filial cheklovi) bo'yicha mahsulotlar so'rovi. */
    private function products(User $user): HasMany
    {
        $query = $user->currentWorkshop()->products();

        if (! $user->canAccessAllBranches()) {
            $query->where('branch_id', $user->branch_id);
        }

        return $query;
    }

    /** Tan narx so'mda (USD mahsulot uchun — kurs bo'yicha). */
    private static function purchaseUzs(Product $p): float
    {
        if ($p->currency === 'USD' && (float) $p->exchange_rate > 0 && $p->purchase_price_usd !== null) {
            return round((float) $p->purchase_price_usd * (float) $p->exchange_rate, 2);
        }

        return (float) ($p->purchase_price_uzs ?? $p->purchase_price ?? 0);
    }

    private function ofBrand(Builder|HasMany $query, int $brandId): Builder|HasMany
    {
        return $query->whereHas('globalProduct', fn ($q) => $q->where('brand_id', $brandId));
    }

    public function index(Request $request): Response
    {
        $counts = $this->products($request->user())
            ->join('global_products', 'global_products.id', '=', 'products.global_product_id')
            ->whereNotNull('global_products.brand_id')
            ->groupBy('global_products.brand_id')
            ->selectRaw('global_products.brand_id, count(*) as products_count')
            ->pluck('products_count', 'brand_id');

        $brands = Brand::whereIn('id', $counts->keys())
            ->where('name', '!=', GlobalProduct::XATO_BRAND)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Brand $b) => ['id' => $b->id, 'name' => $b->name, 'products_count' => (int) $counts[$b->id]]);

        return Inertia::render('ProductBrands/Index', ['brands' => $brands]);
    }

    public function show(Request $request, Brand $brand): Response
    {
        abort_if($brand->name === GlobalProduct::XATO_BRAND, 404);

        $products = $this->ofBrand($this->products($request->user()), $brand->id)
            ->with('category:id,name')
            ->get()
            ->sortBy([fn ($p) => $p->category?->name ?? "\u{FFFF}", 'name'])
            ->values()
            ->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'unit' => $p->unit,
                'sku' => $p->sku,
                'category' => $p->category?->name,
                'purchase_price' => self::purchaseUzs($p),
                'selling_price' => $p->getSellingPriceUzs(),
                'stock_quantity' => (float) $p->stock_quantity,
                'is_active' => (bool) $p->is_active,
            ]);

        return Inertia::render('ProductBrands/Show', [
            'brand' => ['id' => $brand->id, 'name' => $brand->name],
            'products' => $products,
        ]);
    }

    public function update(Request $request, Brand $brand): RedirectResponse
    {
        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.id' => 'required|integer|distinct',
            // Faqat o'zgargan maydonlar keladi — kelmagani (masalan, shu orada sotuv bo'lgan qoldiq) tegilmaydi
            'items.*.purchase_price' => 'sometimes|numeric|min:0|max:9999999999',
            'items.*.selling_price' => 'sometimes|numeric|min:0|max:9999999999',
            'items.*.stock_quantity' => 'sometimes|numeric|min:0|max:99999999',
        ]);

        $items = collect($validated['items'])->keyBy('id');
        $products = $this->ofBrand($this->products($request->user()), $brand->id)
            ->whereIn('products.id', $items->keys())
            ->get();

        // Boshqa kompaniya / filial / brend mahsuloti aralashgan bo'lsa — hech narsa o'zgarmaydi
        abort_if($products->count() !== $items->count(), 403);

        $stock = new StockMovementService();

        DB::transaction(function () use ($products, $items, $stock) {
            foreach ($products as $product) {
                $item = $items[$product->id];
                $prices = [];
                if (array_key_exists('purchase_price', $item) || array_key_exists('selling_price', $item)) {
                    // Narxlar so'mda kiritiladi; kiritilmagani joriy so'mdagi qiymatida qoladi
                    $purchase = $item['purchase_price'] ?? self::purchaseUzs($product);
                    $selling = $item['selling_price'] ?? $product->getSellingPriceUzs();
                    $prices = [
                        'currency' => 'UZS',
                        'purchase_price' => $purchase,
                        'purchase_price_uzs' => $purchase,
                        'selling_price' => $selling,
                        'selling_price_uzs' => $selling,
                    ];
                    $product->update($prices);
                }

                if (array_key_exists('stock_quantity', $item) && (float) $product->stock_quantity !== (float) $item['stock_quantity']) {
                    // Tuzatish: xarajat ham, ta'minotchi qarzi ham yozilmaydi
                    $stock->recordAdjustment($product->id, (float) $item['stock_quantity'], 'Brend sahifasidan tuzatish');
                    // O'rtacha tan narx qayta hisoblangan bo'lishi mumkin — kiritilgan narx ustun
                    if ($prices) {
                        $product->refresh()->update($prices);
                    }
                }
            }
        });

        return back()->with('success', $products->count().' ta mahsulot yangilandi');
    }
}
