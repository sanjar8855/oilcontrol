<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\GlobalProduct;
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
            ->get(['id', 'name', 'unit', 'sku', 'category_id', 'purchase_price', 'selling_price', 'purchase_price_uzs', 'selling_price_uzs', 'stock_quantity', 'is_active'])
            ->sortBy([fn ($p) => $p->category?->name ?? "\u{FFFF}", 'name'])
            ->values()
            ->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'unit' => $p->unit,
                'sku' => $p->sku,
                'category' => $p->category?->name,
                'purchase_price' => (float) ($p->purchase_price_uzs ?? $p->purchase_price),
                'selling_price' => (float) ($p->selling_price_uzs ?? $p->selling_price),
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
            'items.*.purchase_price' => 'required|numeric|min:0',
            'items.*.selling_price' => 'required|numeric|min:0',
            'items.*.stock_quantity' => 'required|numeric|min:0',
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
                $prices = [
                    'currency' => 'UZS',
                    'purchase_price' => $item['purchase_price'],
                    'purchase_price_uzs' => $item['purchase_price'],
                    'selling_price' => $item['selling_price'],
                    'selling_price_uzs' => $item['selling_price'],
                ];
                $product->update($prices);

                if ((float) $product->stock_quantity !== (float) $item['stock_quantity']) {
                    // Tuzatish: xarajat ham, ta'minotchi qarzi ham yozilmaydi
                    $stock->recordAdjustment($product->id, (float) $item['stock_quantity'], 'Brend sahifasidan tuzatish');
                    // O'rtacha tan narx qayta hisoblangan bo'lishi mumkin — kiritilgan narx ustun
                    $product->refresh()->update($prices);
                }
            }
        });

        return back()->with('success', $products->count().' ta mahsulot yangilandi');
    }
}
