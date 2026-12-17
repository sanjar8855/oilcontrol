<?php

namespace Tests\Feature;

use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

/** Hozircha qoldiq hisobga olinmaydi: qoldig'i 0 mahsulot ham kassada chiqadi va sotiladi. */
class SellWithoutStockTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    public function test_zero_stock_products_are_listed_and_can_be_sold(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $client = $workshop->clients()->create(['name' => 'Test', 'phone' => '+998900000000']);
        $vehicle = Vehicle::create(['client_id' => $client->id, 'plate_number' => '01A123AA', 'make' => 'Nexia']);
        $product = $workshop->products()->create([
            'name' => 'Moy 5W-30', 'unit' => 'litr', 'purchase_price' => 50000, 'selling_price' => 70000,
            'stock_quantity' => 0, 'is_active' => true, 'track_inventory' => true,
        ]);

        $this->actingAs($user)->get(route('service-logs.create'))
            ->assertInertia(fn ($page) => $page->where('products.0.id', $product->id));

        $this->actingAs($user)->post(route('service-logs.store'), [
            'vehicle_id' => $vehicle->id,
            'service_date' => now()->toDateString(),
            'odometer_reading' => 1000,
            'next_service_km' => 6000,
            'service_type' => 'Servis',
            'products' => [['id' => $product->id, 'quantity' => 4, 'unit_price' => 70000]],
        ])->assertSessionHasNoErrors();

        $this->assertDatabaseHas('service_log_product', ['product_id' => $product->id, 'quantity' => 4]);
        $this->assertEquals(-4, (float) $product->fresh()->stock_quantity);
    }

    public function test_pos_data_includes_categories_and_zero_stock_car_model_links(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $client = $workshop->clients()->create(['name' => 'Test', 'phone' => '+998900000001']);
        $vehicle = Vehicle::create(['client_id' => $client->id, 'plate_number' => '01A321AA', 'make' => 'Cobalt']);
        $category = \App\Models\Category::create(['workshop_id' => $workshop->id, 'name' => 'Motor moyi', 'type' => 'product', 'slug' => 'motor-moyi', 'is_active' => true]);
        $product = $workshop->products()->create([
            'name' => 'Moy 5W-30', 'unit' => 'litr', 'purchase_price' => 1, 'selling_price' => 2,
            'stock_quantity' => 0, 'is_active' => true, 'category_id' => $category->id,
        ]);
        $make = \App\Models\CarMake::firstOrCreate(['name' => 'Chevrolet']);
        $model = \App\Models\CarModel::create(['car_make_id' => $make->id, 'name' => 'Cobalt', 'oil_capacity_liters' => 4]);
        $model->products()->attach($product->id, ['quantity' => 4]);

        $this->actingAs($user)->get(route('service-logs.create'))
            ->assertInertia(fn ($page) => $page->where('categories.0.id', $category->id)->where('products.0.category_id', $category->id));

        $this->actingAs($user)->getJson(route('vehicles.car-model-info', $vehicle))
            ->assertOk()
            ->assertJsonPath('carModelInfo.recommended_products.0.id', $product->id)
            ->assertJsonPath('carModelInfo.recommended_products.0.category_id', $category->id);
    }
}
