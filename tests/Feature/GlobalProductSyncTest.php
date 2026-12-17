<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\GlobalCategory;
use App\Models\GlobalProduct;
use App\Services\GlobalProductSync;
use App\Services\ProductCreationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

/** Kompaniya nusxalari global katalog bilan sinxron; XATO brendi kompaniyalarga chiqmaydi. */
class GlobalProductSyncTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    private function catalog(): array
    {
        $xato = Brand::create(['name' => 'XATO', 'is_active' => true]);
        $shell = Brand::create(['name' => 'Shell', 'is_active' => true]);
        $oil = GlobalCategory::create(['name' => 'Motor moyi', 'is_active' => true]);
        $atf = GlobalCategory::create(['name' => 'ATF', 'is_active' => true]);
        $good = GlobalProduct::create(['name' => 'Shell 5W-30', 'unit' => 'litr', 'is_active' => true, 'brand_id' => $shell->id, 'global_category_id' => $oil->id, 'viscosity' => '5W-30']);
        $bad = GlobalProduct::create(['name' => 'Bochka 200L', 'unit' => 'litr', 'is_active' => true, 'brand_id' => $xato->id, 'global_category_id' => $oil->id]);

        return compact('xato', 'oil', 'atf', 'good', 'bad');
    }

    public function test_workshop_catalog_and_copy_skip_xato(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $c = $this->catalog();

        $this->actingAs($user)->get(route('products.catalog'))
            ->assertInertia(fn ($page) => $page->where('products.total', 1)
                ->where('brands', fn ($brands) => collect($brands)->pluck('name')->doesntContain('XATO')));

        $result = app(ProductCreationService::class)->copySelectionToWorkshop($workshop, $user, [
            ['global_product_id' => $c['good']->id], ['global_product_id' => $c['bad']->id],
        ], null);

        $this->assertSame(1, $result['created']);
        $this->assertSame([$c['good']->id], $workshop->products()->pluck('global_product_id')->all());
    }

    public function test_sync_command_updates_copies_and_removes_xato(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $c = $this->catalog();
        $oldCat = $workshop->categories()->create(['name' => 'Motor moyi', 'slug' => 'motor-moyi', 'type' => 'product']);
        $copy = $workshop->products()->create(['global_product_id' => $c['good']->id, 'name' => 'Eski nom', 'unit' => 'dona', 'category_id' => $oldCat->id, 'purchase_price' => 0, 'selling_price' => 0]);
        $xatoCopy = $workshop->products()->create(['global_product_id' => $c['bad']->id, 'name' => 'Bochka 200L', 'unit' => 'litr', 'category_id' => $oldCat->id, 'purchase_price' => 0, 'selling_price' => 0]);
        $c['good']->update(['global_category_id' => $c['atf']->id]);

        $this->artisan('global-catalog:sync-products', ['--workshop' => $workshop->id])->assertSuccessful();

        $copy->refresh()->load('category');
        $this->assertSame('Shell 5W-30', $copy->name);
        $this->assertSame('litr', $copy->unit);
        $this->assertSame('ATF', $copy->category->name);
        $this->assertModelMissing($xatoCopy);
        $this->assertModelMissing($oldCat); // bo'shab qoldi
    }

    public function test_global_edit_is_pushed_to_untouched_copies_only(): void
    {
        [, $workshop] = $this->createDirectorWithWorkshop();
        $c = $this->catalog();
        $same = $workshop->products()->create(['global_product_id' => $c['good']->id, 'name' => 'Shell 5W-30', 'unit' => 'litr', 'purchase_price' => 0, 'selling_price' => 0]);
        [, $other] = $this->createDirectorWithWorkshop();
        $renamed = $other->products()->create(['global_product_id' => $c['good']->id, 'name' => 'Mening nomim', 'unit' => 'litr', 'purchase_price' => 0, 'selling_price' => 0]);

        $old = $c['good']->only(['name', 'unit', 'sku', 'barcode', 'global_category_id']);
        $c['good']->update(['name' => 'Shell Helix 5W-30']);
        app(GlobalProductSync::class)->pushChanges($c['good'], $old);

        $this->assertSame('Shell Helix 5W-30', $same->fresh()->name);
        $this->assertSame('Mening nomim', $renamed->fresh()->name);
    }

    public function test_pos_products_carry_viscosity(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $c = $this->catalog();
        $workshop->products()->create(['global_product_id' => $c['good']->id, 'name' => 'Shell 5W-30', 'unit' => 'litr', 'purchase_price' => 0, 'selling_price' => 1, 'is_active' => true]);

        $this->actingAs($user)->get(route('service-logs.create'))
            ->assertInertia(fn ($page) => $page->where('products.0.viscosity', '5W-30'));
    }
}
