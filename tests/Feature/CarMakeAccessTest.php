<?php

namespace Tests\Feature;

use App\Models\CarMake;
use App\Models\CarModel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

class CarMakeAccessTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    public function test_a_superadmin_without_an_active_workshop_can_view_car_makes(): void
    {
        $admin = $this->createSuperAdmin();

        $response = $this->actingAs($admin)->get(route('car-makes.index'));

        $response->assertOk();
    }

    public function test_index_returns_only_own_linked_products_with_slim_fields(): void
    {
        [$director, $workshop] = $this->createDirectorWithWorkshop();
        [, $other] = $this->createDirectorWithWorkshop();
        $make = CarMake::create(['name' => 'Chevrolet']);
        $cobalt = CarModel::create(['car_make_id' => $make->id, 'name' => 'Cobalt']);
        $attrs = ['unit' => 'litr', 'currency' => 'UZS', 'purchase_price_uzs' => 1, 'selling_price_uzs' => 2, 'is_active' => true];
        $category = $workshop->categories()->create(['name' => 'Motor moyi', 'slug' => 'motor-moyi', 'is_active' => true]);
        $own = $workshop->products()->create(['name' => 'Moy 5W-30', 'category_id' => $category->id] + $attrs);
        $foreign = $other->products()->create(['name' => 'Begona moy'] + $attrs);
        $cobalt->products()->attach([$own->id => ['quantity' => 4], $foreign->id => ['quantity' => 3]]);

        $response = $this->actingAs($director)->get(route('car-makes.index'));

        $response->assertOk()->assertInertia(fn ($page) => $page
            ->has('carMakes.0.car_models.0.products', 1)
            ->where('carMakes.0.car_models.0.products.0.id', $own->id)
            ->where('carMakes.0.car_models.0.products.0.pivot.quantity', fn ($q) => (float) $q === 4.0)
            ->where('carMakes.0.car_models.0.products.0', fn ($p) => array_keys($p->all()) == ['id', 'name', 'unit', 'category_id', 'pivot']
                && array_keys($p['pivot']) == ['quantity'])
            ->where('carMakes.0.car_models.0.products.0.category_id', $category->id)
            // Guruhlash uchun faqat o'z kompaniyasining kategoriyalari
            ->where('categories', [$category->id => 'Motor moyi']));
    }

    public function test_summary_lists_makes_with_model_counts_and_make_id_filters_one_make(): void
    {
        [$director] = $this->createDirectorWithWorkshop();
        $chevrolet = CarMake::create(['name' => 'Chevrolet', 'sort_order' => 1]);
        $kia = CarMake::create(['name' => 'Kia', 'sort_order' => 2]);
        CarModel::create(['car_make_id' => $chevrolet->id, 'name' => 'Cobalt']);
        CarModel::create(['car_make_id' => $chevrolet->id, 'name' => 'Captiva']);
        CarModel::create(['car_make_id' => $kia->id, 'name' => 'K5']);

        $this->actingAs($director)->get(route('car-makes.index', ['summary' => 1]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('carMakes', 2)
                ->where('carMakes.0.car_models_count', 2)
                ->where('carMakes.0.car_models.0', fn ($m) => array_keys($m->all()) == ['id', 'car_make_id', 'name'])
                ->where('hasWorkshop', true));

        $this->actingAs($director)->get(route('car-makes.index', ['make_id' => $kia->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('carMakes', 1)
                ->where('carMakes.0.name', 'Kia')
                ->has('carMakes.0.car_models', 1));
    }

    public function test_make_id_includes_global_products_only_for_global_catalog_managers(): void
    {
        $admin = $this->createSuperAdmin();
        [$director] = $this->createDirectorWithWorkshop();
        $make = CarMake::create(['name' => 'Voyah']);
        $free = CarModel::create(['car_make_id' => $make->id, 'name' => 'Free 318']);
        $oil = \App\Models\GlobalProduct::create(['name' => 'Moy 5W-30', 'unit' => 'litr', 'is_active' => true]);
        $free->globalProducts()->attach($oil->id, ['quantity' => 4]);

        $this->actingAs($admin)->get(route('car-makes.index', ['make_id' => $make->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('carMakes.0.car_models.0.global_products', 1)
                ->where('carMakes.0.car_models.0.global_products.0', fn ($p) => array_keys($p->all()) == ['id', 'name', 'unit', 'pivot']
                    && (float) $p['pivot']['quantity'] === 4.0));

        $this->actingAs($director)->get(route('car-makes.index', ['make_id' => $make->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->missing('carMakes.0.car_models.0.global_products'));
    }
}
