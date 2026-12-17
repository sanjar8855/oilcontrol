<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Brand;
use App\Models\GlobalProduct;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Models\Workshop;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

/** Kompaniya "Brendlar" sahifasi: brend bo'yicha mahsulotlar va ommaviy narx/qoldiq kiritish. */
class ProductBrandPageTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    private function product(Workshop $workshop, Brand $brand, array $attrs = []): Product
    {
        $global = GlobalProduct::create(['name' => ($attrs['name'] ?? 'Mahsulot').' '.uniqid(), 'unit' => 'dona', 'brand_id' => $brand->id, 'is_active' => true]);

        return $workshop->products()->create(array_merge([
            'name' => $global->name, 'unit' => 'dona', 'currency' => 'UZS',
            'purchase_price' => 0, 'selling_price' => 0, 'purchase_price_uzs' => 0, 'selling_price_uzs' => 0,
            'stock_quantity' => 0, 'is_active' => true, 'track_inventory' => true,
            'global_product_id' => $global->id,
        ], $attrs));
    }

    private function otherWorkshop(): Workshop
    {
        $owner = User::factory()->create();

        return Workshop::create(['user_id' => $owner->id, 'name' => 'Boshqa', 'phone' => '+998900000009', 'trial_ends_at' => now()->addDays(30)]);
    }

    public function test_index_lists_only_brands_with_workshop_products_and_hides_xato(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $a = Brand::create(['name' => 'Alpha']);
        $b = Brand::create(['name' => 'Beta']);
        $xato = Brand::create(['name' => GlobalProduct::XATO_BRAND]);
        $this->product($workshop, $a);
        $this->product($workshop, $a);
        $this->product($this->otherWorkshop(), $b);
        $this->product($workshop, $xato);

        $this->actingAs($user)->get(route('product-brands.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('ProductBrands/Index')
                ->has('brands', 1)
                ->where('brands.0.id', $a->id)
                ->where('brands.0.products_count', 2));
    }

    public function test_show_lists_all_brand_products_without_pagination(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $a = Brand::create(['name' => 'Alpha']);
        for ($i = 0; $i < 40; $i++) {
            $this->product($workshop, $a);
        }
        $this->product($workshop, Brand::create(['name' => 'Beta']));

        $this->actingAs($user)->get(route('product-brands.show', $a))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('ProductBrands/Show')
                ->where('brand.id', $a->id)
                ->has('products', 40));
    }

    public function test_branch_manager_sees_only_own_branch_products(): void
    {
        [, $workshop] = $this->createDirectorWithWorkshop();
        $mine = Branch::create(['workshop_id' => $workshop->id, 'name' => 'Filial 1']);
        $other = Branch::create(['workshop_id' => $workshop->id, 'name' => 'Filial 2']);
        $manager = User::factory()->create(['branch_id' => $mine->id]);
        $manager->assignRole('manager');
        $a = Brand::create(['name' => 'Alpha']);
        $own = $this->product($workshop, $a, ['branch_id' => $mine->id]);
        $this->product($workshop, $a, ['branch_id' => $other->id]);

        $this->actingAs($manager)->get(route('product-brands.show', $a))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->has('products', 1)->where('products.0.id', $own->id));
    }

    public function test_update_sets_prices_and_stock_as_adjustment(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $a = Brand::create(['name' => 'Alpha']);
        $p = $this->product($workshop, $a);

        $this->actingAs($user)->put(route('product-brands.update', $a), [
            'items' => [['id' => $p->id, 'purchase_price' => 50000, 'selling_price' => 70000, 'stock_quantity' => 5]],
        ])->assertSessionHasNoErrors()->assertRedirect();

        $p->refresh();
        $this->assertEquals(50000, (float) $p->purchase_price_uzs);
        $this->assertEquals(50000, (float) $p->purchase_price);
        $this->assertEquals(70000, (float) $p->selling_price);
        $this->assertEquals(70000, (float) $p->selling_price_uzs);
        $this->assertSame('UZS', $p->currency);
        $this->assertEquals(5, (float) $p->stock_quantity);
        $this->assertSame(1, StockMovement::where('product_id', $p->id)->where('movement_type', 'adjustment')->count());
        $this->assertDatabaseCount('expenses', 0);
    }

    public function test_update_price_only_creates_no_movement(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $a = Brand::create(['name' => 'Alpha']);
        $p = $this->product($workshop, $a, ['stock_quantity' => 3]);

        $this->actingAs($user)->put(route('product-brands.update', $a), [
            'items' => [['id' => $p->id, 'purchase_price' => 1000, 'selling_price' => 2000, 'stock_quantity' => 3]],
        ])->assertSessionHasNoErrors();

        $this->assertEquals(2000, (float) $p->fresh()->selling_price);
        $this->assertSame(0, StockMovement::where('product_id', $p->id)->count());
    }

    public function test_update_keeps_typed_purchase_price_after_adjustment(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $a = Brand::create(['name' => 'Alpha']);
        $p = $this->product($workshop, $a, ['stock_quantity' => 2, 'purchase_price' => 40000, 'purchase_price_uzs' => 40000]);
        StockMovement::create([
            'product_id' => $p->id, 'workshop_id' => $workshop->id, 'movement_type' => 'in', 'quantity' => 2,
            'remaining_quantity' => 2, 'unit_cost_uzs' => 40000, 'currency' => 'UZS',
        ]);

        $this->actingAs($user)->put(route('product-brands.update', $a), [
            'items' => [['id' => $p->id, 'purchase_price' => 50000, 'selling_price' => 70000, 'stock_quantity' => 10]],
        ])->assertSessionHasNoErrors();

        $p->refresh();
        $this->assertEquals(50000, (float) $p->purchase_price);
        $this->assertEquals(50000, (float) $p->purchase_price_uzs);
        $this->assertEquals(10, (float) $p->stock_quantity);
    }

    public function test_update_rejects_foreign_products(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $a = Brand::create(['name' => 'Alpha']);
        $foreign = $this->product($this->otherWorkshop(), $a, ['selling_price' => 1]);
        $otherBrand = $this->product($workshop, Brand::create(['name' => 'Beta']), ['selling_price' => 1]);

        foreach ([$foreign, $otherBrand] as $p) {
            $this->actingAs($user)->put(route('product-brands.update', $a), [
                'items' => [['id' => $p->id, 'purchase_price' => 9, 'selling_price' => 9, 'stock_quantity' => 9]],
            ])->assertForbidden();

            $this->assertEquals(1, (float) $p->fresh()->selling_price);
            $this->assertEquals(0, (float) $p->fresh()->stock_quantity);
        }
    }

    public function test_price_only_edit_does_not_reset_stock_sold_meanwhile(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $a = Brand::create(['name' => 'Alpha']);
        $p = $this->product($workshop, $a, ['stock_quantity' => 10]);
        $p->update(['stock_quantity' => 6]); // tahrir oynasi ochiq turganda sotuv bo'ldi

        $this->actingAs($user)->put(route('product-brands.update', $a), [
            'items' => [['id' => $p->id, 'selling_price' => 2000]],
        ])->assertSessionHasNoErrors();

        $this->assertEquals(6, (float) $p->fresh()->stock_quantity);
        $this->assertEquals(2000, (float) $p->fresh()->selling_price);
        $this->assertSame(0, StockMovement::where('product_id', $p->id)->count());
    }

    public function test_usd_product_shows_and_keeps_converted_uzs_prices(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $a = Brand::create(['name' => 'Alpha']);
        $p = $this->product($workshop, $a, [
            'currency' => 'USD', 'exchange_rate' => 12800,
            'purchase_price_usd' => 4, 'selling_price_usd' => 5,
            'purchase_price_uzs' => null, 'selling_price_uzs' => null, 'purchase_price' => 4, 'selling_price' => 5,
        ]);

        $this->actingAs($user)->get(route('product-brands.show', $a))
            ->assertInertia(fn ($page) => $page->where('products.0.purchase_price', 51200)->where('products.0.selling_price', 64000));

        $this->actingAs($user)->put(route('product-brands.update', $a), [
            'items' => [['id' => $p->id, 'selling_price' => 70000]],
        ])->assertSessionHasNoErrors();

        $p->refresh();
        $this->assertSame('UZS', $p->currency);
        $this->assertEquals(70000, (float) $p->selling_price_uzs);
        $this->assertEquals(51200, (float) $p->purchase_price_uzs);
        $this->assertEquals(51200, (float) $p->purchase_price);
    }
}
