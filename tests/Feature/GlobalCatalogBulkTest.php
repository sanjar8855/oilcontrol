<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\GlobalCategory;
use App\Models\GlobalProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

class GlobalCatalogBulkTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    private function product(string $name, ?int $categoryId = null, ?int $brandId = null): GlobalProduct
    {
        return GlobalProduct::create([
            'name' => $name,
            'unit' => 'dona',
            'is_active' => true,
            'global_category_id' => $categoryId,
            'brand_id' => $brandId,
        ]);
    }

    public function test_superadmin_bulk_assigns_a_category(): void
    {
        $admin = $this->createSuperAdmin();
        $category = GlobalCategory::create(['name' => 'Filtrlar', 'is_active' => true]);
        $a = $this->product('A');
        $b = $this->product('B');
        $c = $this->product('C');

        $this->actingAs($admin)
            ->post(route('global-products.bulk-assign'), ['ids' => [$a->id, $b->id], 'field' => 'category', 'value_id' => $category->id])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertSame($category->id, $a->fresh()->global_category_id);
        $this->assertSame($category->id, $b->fresh()->global_category_id);
        $this->assertNull($c->fresh()->global_category_id);
    }

    public function test_superadmin_bulk_assigns_and_clears_a_brand(): void
    {
        $admin = $this->createSuperAdmin();
        $brand = Brand::create(['name' => 'Mobil', 'is_active' => true]);
        $a = $this->product('A');

        $this->actingAs($admin)->post(route('global-products.bulk-assign'), ['ids' => [$a->id], 'field' => 'brand', 'value_id' => $brand->id]);
        $this->assertSame($brand->id, $a->fresh()->brand_id);

        $this->actingAs($admin)->post(route('global-products.bulk-assign'), ['ids' => [$a->id], 'field' => 'brand', 'value_id' => null]);
        $this->assertNull($a->fresh()->brand_id);
    }

    public function test_director_cannot_bulk_assign(): void
    {
        [$director] = $this->createDirectorWithWorkshop();
        $a = $this->product('A');

        $this->actingAs($director)
            ->post(route('global-products.bulk-assign'), ['ids' => [$a->id], 'field' => 'category', 'value_id' => null])
            ->assertForbidden();
    }

    public function test_global_products_index_filters_uncategorized_and_offers_all_options(): void
    {
        $admin = $this->createSuperAdmin();
        $category = GlobalCategory::create(['name' => 'Moylar', 'is_active' => true]);
        GlobalCategory::create(['name' => "Bo'sh", 'is_active' => true]);
        Brand::create(['name' => 'Bo\'sh brend', 'is_active' => true]);
        $this->product('Kategoriyali', $category->id);
        $this->product('Kategoriyasiz');

        $this->actingAs($admin)
            ->get(route('global-products.index', ['category_id' => 'none']))
            ->assertInertia(fn ($page) => $page
                ->has('products.data', 1)
                ->where('products.data.0.name', 'Kategoriyasiz')
                ->where('uncategorizedCount', 1)
                ->has('categoryOptions', 2)
                ->has('brandOptions', 1));
    }

    public function test_superadmin_renames_a_brand(): void
    {
        $admin = $this->createSuperAdmin();
        $brand = Brand::create(['name' => 'Mobl', 'is_active' => true]);

        $this->actingAs($admin)->put(route('brands.update', $brand), ['name' => 'Mobil'])->assertRedirect();

        $this->assertSame('Mobil', $brand->fresh()->name);
    }

    public function test_catalog_returns_category_counts_within_a_brand(): void
    {
        [$director] = $this->createDirectorWithWorkshop();
        $mobil = Brand::create(['name' => 'Mobil', 'is_active' => true]);
        $oils = GlobalCategory::create(['name' => 'Moylar', 'is_active' => true]);
        $filters = GlobalCategory::create(['name' => 'Filtrlar', 'is_active' => true]);
        $this->product('M1', $oils->id, $mobil->id);
        $this->product('M2', $oils->id, $mobil->id);
        $this->product('M3', null, $mobil->id);
        $this->product('Boshqa', $filters->id);

        $this->actingAs($director)
            ->get(route('products.catalog', ['brand_id' => $mobil->id]))
            ->assertInertia(fn ($page) => $page
                ->has('products.data', 3)
                ->has('brandCategories', 1)
                ->where('brandCategories.0.name', 'Moylar')
                ->where('brandCategories.0.products_count', 2)
                ->where('brandUncategorizedCount', 1));

        $this->actingAs($director)
            ->get(route('products.catalog', ['brand_id' => $mobil->id, 'category_id' => 'none']))
            ->assertInertia(fn ($page) => $page->has('products.data', 1)->where('products.data.0.name', 'M3'));

        $this->actingAs($director)
            ->get(route('products.catalog', ['brand_id' => 'none']))
            ->assertInertia(fn ($page) => $page
                ->has('products.data', 1)
                ->where('products.data.0.name', 'Boshqa')
                ->where('unbrandedCount', 1));
    }
}
