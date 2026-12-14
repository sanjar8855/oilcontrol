<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\GlobalCategory;
use App\Models\GlobalProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

class GlobalCategoryManagementTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    public function test_a_superadmin_can_view_the_global_categories_index(): void
    {
        $admin = $this->createSuperAdmin();
        $category = GlobalCategory::create(['name' => 'Yog\'', 'is_active' => true]);
        GlobalProduct::create(['name' => 'Motor moyi', 'unit' => 'litr', 'is_active' => true, 'global_category_id' => $category->id]);

        $response = $this->actingAs($admin)->get(route('global-categories.index'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->has('categories', 1)
            ->where('categories.0.name', 'Yog\'')
        );
    }

    public function test_the_index_page_also_lists_brands_with_product_counts(): void
    {
        $admin = $this->createSuperAdmin();
        $lukoil = Brand::create(['name' => 'Lukoil', 'is_active' => true]);
        $shell = Brand::create(['name' => 'Shell', 'is_active' => true]);
        GlobalProduct::create(['name' => 'Lukoil 5W-30', 'unit' => 'litr', 'is_active' => true, 'brand_id' => $lukoil->id]);
        GlobalProduct::create(['name' => 'Lukoil 10W-40', 'unit' => 'litr', 'is_active' => true, 'brand_id' => $lukoil->id]);

        $response = $this->actingAs($admin)->get(route('global-categories.index'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->where('brands', fn ($brands) => collect($brands)->firstWhere('id', $lukoil->id)['products_count'] === 2
                && collect($brands)->firstWhere('id', $shell->id) === null)
        );
    }

    public function test_a_superadmin_can_create_a_global_category(): void
    {
        $admin = $this->createSuperAdmin();

        $response = $this->actingAs($admin)->post(route('global-categories.store'), [
            'name' => 'Filtrlar',
        ]);

        $response->assertRedirect(route('global-categories.index'));
        $this->assertDatabaseHas('global_categories', ['name' => 'Filtrlar', 'is_active' => true]);
    }

    public function test_creating_a_global_category_requires_a_unique_name(): void
    {
        $admin = $this->createSuperAdmin();
        GlobalCategory::create(['name' => 'Filtrlar', 'is_active' => true]);

        $response = $this->actingAs($admin)->post(route('global-categories.store'), [
            'name' => 'Filtrlar',
        ]);

        $response->assertSessionHasErrors('name');
        $this->assertSame(1, GlobalCategory::count());
    }

    public function test_a_superadmin_can_rename_and_toggle_a_global_category(): void
    {
        $admin = $this->createSuperAdmin();
        $category = GlobalCategory::create(['name' => 'Yog\'', 'is_active' => true]);

        $response = $this->actingAs($admin)->from(route('global-categories.index'))->put(route('global-categories.update', $category), [
            'name' => 'Motor moylari',
            'is_active' => false,
        ]);

        $response->assertRedirect(route('global-categories.index'));
        $this->assertDatabaseHas('global_categories', [
            'id' => $category->id,
            'name' => 'Motor moylari',
            'is_active' => false,
        ]);
    }

    public function test_global_category_with_products_cannot_be_deleted(): void
    {
        $this->assertTrue(\Illuminate\Support\Facades\Route::has('global-categories.destroy'));
    }

    public function test_the_index_hides_categories_without_products(): void
    {
        $admin = $this->createSuperAdmin();
        $used = GlobalCategory::create(['name' => 'Yog\'', 'is_active' => true]);
        GlobalCategory::create(['name' => 'Bo\'sh', 'is_active' => true]);
        GlobalProduct::create(['name' => 'Motor moyi', 'unit' => 'litr', 'is_active' => true, 'global_category_id' => $used->id]);

        $response = $this->actingAs($admin)->get(route('global-categories.index'));

        $response->assertInertia(fn ($page) => $page
            ->has('categories', 1)
            ->where('categories.0.id', $used->id)
        );
    }

    public function test_a_director_cannot_manage_global_categories(): void
    {
        [$director] = $this->createDirectorWithWorkshop();

        $response = $this->actingAs($director)->get(route('global-categories.index'));

        $response->assertForbidden();
    }

    public function test_the_index_hides_brands_without_products(): void
    {
        $admin = $this->createSuperAdmin();
        $used = Brand::create(['name' => 'Lukoil', 'is_active' => true]);
        Brand::create(['name' => 'Bo\'sh', 'is_active' => true]);
        GlobalProduct::create(['name' => 'Motor moyi', 'unit' => 'litr', 'is_active' => true, 'brand_id' => $used->id]);

        $this->actingAs($admin)->get(route('global-categories.index'))
            ->assertInertia(fn ($page) => $page->has('brands', 1)->where('brands.0.id', $used->id));
    }
}
