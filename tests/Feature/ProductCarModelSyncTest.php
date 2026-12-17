<?php

namespace Tests\Feature;

use App\Models\CarMake;
use App\Models\CarModel;
use App\Models\GlobalProduct;
use App\Services\ProductCreationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

class ProductCarModelSyncTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    private function globalWithCars(): array
    {
        $make = CarMake::create(['name' => 'Chevrolet']);
        $cobalt = CarModel::create(['car_make_id' => $make->id, 'name' => 'Cobalt']);
        $gentra = CarModel::create(['car_make_id' => $make->id, 'name' => 'Gentra']);
        $global = GlobalProduct::create(['name' => 'MF 002 SPARK, COBALT, GENTRA', 'unit' => 'dona', 'is_active' => true]);
        $global->carModels()->attach([$cobalt->id => ['quantity' => 1], $gentra->id => ['quantity' => 2]]);

        return [$global, $cobalt, $gentra];
    }

    public function test_copying_global_product_brings_car_model_links(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        [$global, $cobalt, $gentra] = $this->globalWithCars();

        app(ProductCreationService::class)->copySelectionToWorkshop(
            $workshop, $user, [['global_product_id' => $global->id]], null
        );

        $product = $workshop->products()->where('global_product_id', $global->id)->firstOrFail();
        $this->assertEqualsCanonicalizing([$cobalt->id, $gentra->id], $product->localCarModels()->pluck('car_models.id')->all());
        $this->assertEquals(2, (float) $product->localCarModels()->find($gentra->id)->pivot->quantity);
    }

    public function test_sync_command_copies_links_to_existing_workshop_products(): void
    {
        [, $workshop] = $this->createDirectorWithWorkshop();
        [$global, $cobalt] = $this->globalWithCars();
        $product = $workshop->products()->create([
            'global_product_id' => $global->id, 'name' => $global->name, 'unit' => 'dona', 'currency' => 'UZS',
            'purchase_price_uzs' => 0, 'selling_price_uzs' => 0, 'is_active' => true, 'track_inventory' => true,
        ]);

        $this->artisan('global-catalog:sync-car-models', ['--workshop' => $workshop->id])->assertSuccessful();
        $this->assertSame(2, $product->localCarModels()->count());

        // idempotent, qo'lda qo'shilgan bog'lanish saqlanadi
        $extra = CarModel::create(['car_make_id' => $cobalt->car_make_id, 'name' => 'Nexia 3']);
        $product->localCarModels()->attach($extra->id, ['quantity' => 1]);
        $this->artisan('global-catalog:sync-car-models', ['--workshop' => $workshop->id])->assertSuccessful();
        $this->assertSame(3, $product->localCarModels()->count());
    }
}
