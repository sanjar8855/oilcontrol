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

    public function test_superadmin_deletes_empty_brand_and_category_but_not_used_ones(): void
    {
        $admin = $this->createSuperAdmin();
        $brand = Brand::create(['name' => 'Mobil', 'is_active' => true]);
        $category = GlobalCategory::create(['name' => 'Moylar', 'is_active' => true]);
        $a = $this->product('A', $category->id, $brand->id);

        $this->actingAs($admin)->delete(route('brands.destroy', $brand))->assertSessionHas('error');
        $this->actingAs($admin)->delete(route('global-categories.destroy', $category))->assertSessionHas('error');
        $this->assertNotNull($brand->fresh());
        $this->assertNotNull($category->fresh());

        $a->delete();
        $this->actingAs($admin)->delete(route('brands.destroy', $brand))->assertSessionHas('success');
        $this->actingAs($admin)->delete(route('global-categories.destroy', $category))->assertSessionHas('success');
        $this->assertNull($brand->fresh());
        $this->assertNull($category->fresh());
    }

    public function test_director_cannot_delete_brand_or_category(): void
    {
        [$director] = $this->createDirectorWithWorkshop();
        $brand = Brand::create(['name' => 'Mobil', 'is_active' => true]);
        $category = GlobalCategory::create(['name' => 'Moylar', 'is_active' => true]);

        $this->actingAs($director)->delete(route('brands.destroy', $brand))->assertForbidden();
        $this->actingAs($director)->delete(route('global-categories.destroy', $category))->assertForbidden();
        $this->assertNotNull($brand->fresh());
        $this->assertNotNull($category->fresh());
    }

    public function test_brands_page_lists_all_brands_with_counts(): void
    {
        $admin = $this->createSuperAdmin();
        $mobil = Brand::create(['name' => 'Mobil', 'is_active' => true]);
        Brand::create(['name' => "Bo'sh", 'is_active' => true]);
        $this->product('A', null, $mobil->id);

        $this->actingAs($admin)->get(route('brands.index'))
            ->assertInertia(fn ($page) => $page->component('Brands/Index')
                ->has('brands', 2)
                ->where('brands.0.name', 'Mobil')
                ->where('brands.0.products_count', 1));
    }

    public function test_website_creates_brand_with_redirect_and_quick_add_still_returns_json(): void
    {
        $admin = $this->createSuperAdmin();

        $this->actingAs($admin)->post(route('brands.store'), ['name' => 'Castrol'], ['X-Inertia' => 'true'])
            ->assertRedirect()->assertSessionHas('success');
        $this->actingAs($admin)->postJson(route('brands.store'), ['name' => ' castrol '])
            ->assertJson(['name' => 'Castrol']);
        $this->assertSame(1, Brand::count());
    }

    public function test_products_page_exposes_the_opened_category(): void
    {
        $admin = $this->createSuperAdmin();
        $category = GlobalCategory::create(['name' => 'Moylar', 'is_active' => true]);

        $this->actingAs($admin)->get(route('global-products.index', ['category_id' => $category->id]))
            ->assertInertia(fn ($page) => $page->where('currentCategory.name', 'Moylar')->where('currentBrand', null));
    }

    public function test_create_form_is_prefilled_from_brand_and_returns_to_brand_page(): void
    {
        $admin = $this->createSuperAdmin();
        $brand = Brand::create(['name' => 'Mobil', 'is_active' => true]);

        $this->actingAs($admin)->get(route('global-products.create', ['brand_id' => $brand->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('defaults.brand_id', $brand->id)->where('defaults.return_to', 'brand'));

        $this->actingAs($admin)
            ->post(route('global-products.store'), ['name' => 'Mobil 1 5W-30', 'unit' => 'litr', 'brand_id' => $brand->id, 'is_active' => true, 'return_to' => 'brand'])
            ->assertRedirect(route('global-products.index', ['brand_id' => $brand->id]));
    }

    public function test_create_form_is_prefilled_from_category_and_returns_to_category_page(): void
    {
        $admin = $this->createSuperAdmin();
        $category = GlobalCategory::create(['name' => 'Moy filtrlari', 'is_active' => true]);

        $this->actingAs($admin)->get(route('global-products.create', ['category_id' => $category->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('defaults.category_name', 'Moy filtrlari')->where('defaults.return_to', 'category'));

        $this->actingAs($admin)
            ->post(route('global-products.store'), ['name' => 'Filtr X', 'unit' => 'dona', 'category_name' => 'Moy filtrlari', 'is_active' => true, 'return_to' => 'category'])
            ->assertRedirect(route('global-products.index', ['category_id' => $category->id]));
    }
}
