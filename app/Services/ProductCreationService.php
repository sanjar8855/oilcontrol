<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Category;
use App\Models\GlobalCategory;
use App\Models\GlobalProduct;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\User;
use App\Models\Workshop;
use Illuminate\Support\Str;

/**
 * Mahsulot yaratishning umumiy yo'li — ProductController (qo'lda qo'shish,
 * ko'p qo'shish, katalogdan nusxalash) va OnboardingController (1-qadam)
 * o'rtasida umumiy: boshlang'ich qoldiq StockMovementService orqali qayd
 * qilinadi, xarid narxi ta'minotchiga qarz yoki Xarajat sifatida yoziladi,
 * mahsulot esa GlobalProductMatcher orqali global katalog bilan
 * moslashtiriladi/bog'lanadi.
 */
class ProductCreationService
{
    public function __construct(private GlobalProductMatcher $matcher)
    {
    }

    /**
     * Formadan qo'lda kiritilgan (yoki ro'yxatdan tanlangan) kategoriya va brend
     * nomlarini hal qiladi: kategoriya ham global katalogda, ham ustaxonada
     * (bo'lmasa) yaratiladi va category_id ga aylanadi; brend global
     * brendlar ro'yxatiga qo'shiladi. Natija: [validated, brandId].
     *
     * @return array{0: array, 1: int|null}
     */
    public function resolveTaxonomy(Workshop $workshop, array $validated): array
    {
        if (array_key_exists('category_name', $validated)) {
            $name = trim((string) $validated['category_name']);
            // Avval global — keyin ustaxonada ham o'sha (kanonik) nom bilan.
            $validated['category_id'] = $name === '' ? null : $this->workshopCategory($workshop, $this->globalCategory($name)->name)->id;
        }

        $brandName = trim((string) ($validated['brand_name'] ?? ''));
        $brandId = $brandName === '' ? null : $this->brand($brandName)->id;

        unset($validated['category_name'], $validated['brand_name']);

        return [$validated, $brandId];
    }

    /**
     * Mahsulot bog'langan global mahsulotda kategoriya/brend bo'sh bo'lsa —
     * ustaxona kiritganini o'tkazib qo'yadi (mavjudini hech qachon almashtirmaydi).
     */
    public function syncGlobalTaxonomy(Product $product, ?int $brandId): void
    {
        $global = $product->globalProduct;
        if (!$global) {
            return;
        }

        $fill = [];
        if ($brandId && !$global->brand_id) {
            $fill['brand_id'] = $brandId;
        }
        $categoryName = $product->category?->name;
        if ($categoryName && !$global->global_category_id) {
            $fill['global_category_id'] = $this->globalCategory($categoryName)->id;
        }
        if ($fill) {
            $global->update($fill);
        }
    }

    public function createWithInitialStock(Workshop $workshop, User $user, array $validated, ?int $brandId = null): Product
    {
        $initialStock = $validated['stock_quantity'] ?? 0;
        $validated['stock_quantity'] = 0;

        $product = $workshop->products()->create($validated);

        if (is_null($product->global_product_id)) {
            $this->linkToGlobalCatalog($product, $workshop);
        }
        $this->syncGlobalTaxonomy($product->refresh(), $brandId);
        // Global mahsulotga bog'langan moshina turlari ham kompaniyaga ko'chadi
        $product->syncCarModelsFromGlobal();

        if ($initialStock > 0 && $product->track_inventory) {
            $stockService = new StockMovementService();

            // recordIncoming increments $product->stock_quantity by $initialStock (0 -> $initialStock).
            $stockService->recordIncoming(
                productId: $product->id,
                quantity: $initialStock,
                unitCostUsd: $product->purchase_price_usd,
                unitCostUzs: $product->purchase_price_uzs,
                currency: $product->currency,
                referenceType: 'InitialStock',
                referenceId: null,
                notes: "Boshlang'ich qoldiq"
            );
            $product->stock_quantity = $initialStock;

            InventoryTransaction::create([
                'workshop_id' => $workshop->id,
                'branch_id' => $product->branch_id,
                'product_id' => $product->id,
                'type' => 'in',
                'quantity' => $initialStock,
                'quantity_before' => 0,
                'quantity_after' => $initialStock,
                'unit_price' => $product->getPurchasePrice(),
                'total_price' => $initialStock * $product->getPurchasePrice(),
                'reason' => 'Boshlang\'ich qoldiq',
                'transaction_date' => now(),
            ]);

            $totalCost = $initialStock * $product->getPurchasePrice();

            if ($product->supplier_id) {
                (new SupplierLedgerService())->recordPurchase(
                    workshopId: $workshop->id,
                    supplierId: $product->supplier_id,
                    amount: $totalCost,
                    currency: $product->currency,
                    description: "Mahsulot sotib olish: {$product->name} ({$initialStock} {$product->unit})",
                    referenceType: 'Product',
                    referenceId: $product->id,
                    userId: $user->id,
                );
            } else {
                $workshop->expenses()->create([
                    'branch_id' => $product->branch_id,
                    'category' => 'Boshqa',
                    'title' => "Mahsulot sotib olish: {$product->name}",
                    'description' => "Boshlang'ich qoldiq: {$initialStock} {$product->unit}",
                    'amount' => $totalCost,
                    'expense_date' => now(),
                    'payment_method' => null,
                ]);
            }
        }

        return $product;
    }

    /**
     * Tanlangan global mahsulotlarni workshopga nusxa ko'chiradi. Allaqachon
     * nusxa olingan (global_product_id workshopda mavjud) elementlar
     * o'tkazib yuboriladi.
     *
     * @param  array<int, array{global_product_id: int, purchase_price?: float, selling_price?: float, stock_quantity?: int, min_stock_level?: int}>  $items
     * @return array{created: int, skipped: int}
     */
    public function copySelectionToWorkshop(Workshop $workshop, User $user, array $items, ?int $branchId): array
    {
        $alreadyCopied = $workshop->products()
            ->whereNotNull('global_product_id')
            ->pluck('global_product_id')
            ->all();

        $created = 0;
        $skipped = 0;

        $globalProducts = GlobalProduct::with('globalCategory')
            ->withoutXato() // XATO brendidagi mahsulotlar kompaniyaga qo'shilmaydi
            ->whereIn('id', collect($items)->pluck('global_product_id'))
            ->get()
            ->keyBy('id');

        foreach ($items as $item) {
            if (in_array($item['global_product_id'], $alreadyCopied, true)) {
                $skipped++;
                continue;
            }

            $globalProduct = $globalProducts->get($item['global_product_id']);
            if (!$globalProduct) {
                continue;
            }

            $categoryId = null;
            if ($globalProduct->globalCategory) {
                $categoryName = $globalProduct->globalCategory->name;
                $categoryId = $workshop->categories()->firstOrCreate(
                    ['name' => $categoryName],
                    ['slug' => Str::slug($categoryName), 'is_active' => true]
                )->id;
            }

            $this->createWithInitialStock($workshop, $user, [
                'global_product_id' => $globalProduct->id,
                'category_id' => $categoryId,
                'name' => $globalProduct->name,
                'sku' => $globalProduct->sku,
                'description' => $globalProduct->description,
                'unit' => $globalProduct->unit,
                'barcode' => $globalProduct->barcode,
                'currency' => 'UZS',
                'purchase_price_uzs' => $item['purchase_price'] ?? 0,
                'selling_price_uzs' => $item['selling_price'] ?? 0,
                'purchase_price' => $item['purchase_price'] ?? 0,
                'selling_price' => $item['selling_price'] ?? 0,
                'stock_quantity' => $item['stock_quantity'] ?? 0,
                'min_stock_level' => $item['min_stock_level'] ?? 0,
                'is_active' => true,
                'track_inventory' => true,
                'branch_id' => $branchId,
            ]);

            $alreadyCopied[] = $globalProduct->id;
            $created++;
        }

        return ['created' => $created, 'skipped' => $skipped];
    }

    private function linkToGlobalCatalog(Product $product, Workshop $workshop): void
    {
        $globalProduct = $this->matcher->findOrCreateFor([
            'name' => $product->name,
            'sku' => $product->sku,
            'barcode' => $product->barcode,
            'unit' => $product->unit,
            'description' => $product->description,
            'category_name' => $product->category?->name,
        ]);

        $alreadyLinkedInWorkshop = $workshop->products()
            ->where('id', '!=', $product->id)
            ->where('global_product_id', $globalProduct->id)
            ->exists();

        if ($alreadyLinkedInWorkshop) {
            return;
        }

        $product->update(['global_product_id' => $globalProduct->id]);
    }

    private function workshopCategory(Workshop $workshop, string $name): Category
    {
        return $workshop->categories()
            ->where(fn ($q) => $q->where('type', 'product')->orWhereNull('type'))
            ->whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($name)])
            ->first()
            ?? $workshop->categories()->create(['name' => $name, 'slug' => Str::slug($name), 'type' => 'product', 'is_active' => true]);
    }

    private function globalCategory(string $name): GlobalCategory
    {
        return GlobalCategory::whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($name)])->first()
            ?? GlobalCategory::create(['name' => $name, 'is_active' => true]);
    }

    private function brand(string $name): Brand
    {
        return Brand::whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($name)])->first()
            ?? Brand::create(['name' => $name, 'is_active' => true]);
    }
}
