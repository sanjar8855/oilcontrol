<?php

namespace Tests\Feature;

use App\Models\GlobalProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

class GlobalProductViscosityTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    public function test_storing_a_global_product_saves_normalized_viscosity(): void
    {
        $admin = $this->createSuperAdmin();

        $this->actingAs($admin)->post(route('global-products.store'), [
            'name' => 'Helix', 'unit' => 'litr', 'is_active' => true, 'viscosity' => ' 10w-20 ',
        ])->assertRedirect();

        $this->assertDatabaseHas('global_products', ['name' => 'Helix', 'viscosity' => '10W-20']);
    }

    public function test_updating_can_set_and_clear_viscosity(): void
    {
        $admin = $this->createSuperAdmin();
        $product = GlobalProduct::create(['name' => 'Moy', 'unit' => 'litr', 'is_active' => true]);
        $payload = ['name' => 'Moy', 'unit' => 'litr', 'is_active' => true];

        $this->actingAs($admin)->put(route('global-products.update', $product), $payload + ['viscosity' => '5w-30']);
        $this->assertSame('5W-30', $product->fresh()->viscosity);

        $this->actingAs($admin)->put(route('global-products.update', $product), $payload + ['viscosity' => '']);
        $this->assertNull($product->fresh()->viscosity);
    }

    public function test_form_pages_receive_existing_viscosity_options(): void
    {
        $admin = $this->createSuperAdmin();
        $product = GlobalProduct::create(['name' => 'A', 'unit' => 'litr', 'is_active' => true, 'viscosity' => '5W-40']);
        GlobalProduct::create(['name' => 'B', 'unit' => 'litr', 'is_active' => true, 'viscosity' => '5W-40']);
        GlobalProduct::create(['name' => 'C', 'unit' => 'litr', 'is_active' => true, 'viscosity' => '0W-20']);

        $this->actingAs($admin)->get(route('global-products.create'))
            ->assertInertia(fn ($page) => $page->where('viscosityOptions', ['0W-20', '5W-40']));
        $this->actingAs($admin)->get(route('global-products.edit', $product))
            ->assertInertia(fn ($page) => $page->where('viscosityOptions', ['0W-20', '5W-40'])->where('product.viscosity', '5W-40'));
    }
}
