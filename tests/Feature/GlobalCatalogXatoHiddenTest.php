<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\GlobalCategory;
use App\Models\GlobalProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

/** XATO brendidagi mahsulotlar kategoriyalarda ko'rinmaydi — faqat XATO brendining o'zida. */
class GlobalCatalogXatoHiddenTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    private function seedCatalog(): array
    {
        $xato = Brand::create(['name' => 'XATO', 'is_active' => true]);
        $shell = Brand::create(['name' => 'Shell', 'is_active' => true]);
        $oil = GlobalCategory::create(['name' => 'Motor moyi', 'is_active' => true]);
        $filter = GlobalCategory::create(['name' => 'Moy filtri', 'is_active' => true]);
        $good = GlobalProduct::create(['name' => 'Shell 5W-30', 'unit' => 'litr', 'is_active' => true, 'brand_id' => $shell->id, 'global_category_id' => $oil->id]);
        $noBrand = GlobalProduct::create(['name' => 'Moy 10W-40', 'unit' => 'litr', 'is_active' => true, 'global_category_id' => $oil->id]);
        $bad = GlobalProduct::create(['name' => 'Bochka 200L', 'unit' => 'litr', 'is_active' => true, 'brand_id' => $xato->id, 'global_category_id' => $oil->id]);
        // Faqat XATO mahsuloti bor kategoriya
        GlobalProduct::create(['name' => 'MF 001', 'unit' => 'dona', 'is_active' => true, 'brand_id' => $xato->id, 'global_category_id' => $filter->id]);

        return compact('xato', 'shell', 'oil', 'filter', 'good', 'noBrand', 'bad');
    }

    public function test_category_counts_exclude_xato_products(): void
    {
        $c = $this->seedCatalog();

        $this->actingAs($this->createSuperAdmin())->get(route('global-categories.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('categories', 1)
                ->where('categories.0.id', $c['oil']->id)
                ->where('categories.0.global_products_count', 2)
                // Faqat XATO mahsuloti bor kategoriya "bo'sh" ro'yxatga tushadi
                ->where('emptyCategories', fn ($e) => collect($e)->pluck('id')->all() === [$c['filter']->id])
                // XATO brendi brendlar ro'yxatida ko'rinib turadi
                ->where('brands', fn ($b) => collect($b)->firstWhere('id', $c['xato']->id)['products_count'] === 2));
    }

    public function test_category_product_list_hides_xato_but_brand_list_shows_it(): void
    {
        $c = $this->seedCatalog();
        $admin = $this->createSuperAdmin();

        $this->actingAs($admin)->get(route('global-products.index', ['category_id' => $c['oil']->id]))
            ->assertInertia(fn ($page) => $page
                ->where('products.data', fn ($d) => collect($d)->pluck('id')->sort()->values()->all() === collect([$c['good']->id, $c['noBrand']->id])->sort()->values()->all())
                ->where('categories', fn ($cats) => collect($cats)->firstWhere('id', $c['oil']->id)['products_count'] === 2));

        $this->actingAs($admin)->get(route('global-products.index', ['brand_id' => $c['xato']->id]))
            ->assertInertia(fn ($page) => $page->has('products.data', 2));

        $this->actingAs($admin)->get(route('global-products.index', ['brand_id' => $c['xato']->id, 'category_id' => $c['oil']->id]))
            ->assertInertia(fn ($page) => $page->has('products.data', 1)->where('products.data.0.id', $c['bad']->id));
    }
}
