<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Product;
use App\Models\Salary;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\Workshop;
use App\Services\StockMovementService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

/**
 * Vue → React o'tishida topilgan va tuzatilgan backend xatolari uchun testlar.
 */
class ReactMigrationFixesTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    private function vehicleFor(Workshop $workshop): Vehicle
    {
        $client = $workshop->clients()->create(['name' => 'Aziz', 'phone' => '+998901112233']);

        return Vehicle::create(['client_id' => $client->id, 'plate_number' => '01 A 777 AA', 'make' => 'Cobalt']);
    }

    private function oilWithStock(Workshop $workshop, float $litres): Product
    {
        $product = Product::create([
            'workshop_id' => $workshop->id,
            'name' => 'Shell Helix 5W-30 (quyma)',
            'unit' => 'litr',
            'currency' => 'UZS',
            'purchase_price_uzs' => 50000,
            'selling_price_uzs' => 60000,
            'purchase_price' => 50000,
            'selling_price' => 60000,
            'stock_quantity' => 0,
        ]);

        (new StockMovementService())->recordIncoming($product->id, $litres, null, 50000, 'UZS');

        return $product->fresh();
    }

    public function test_fractional_litres_are_stored_and_deducted_exactly(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $this->actingAs($user);
        $vehicle = $this->vehicleFor($workshop);
        $oil = $this->oilWithStock($workshop, 10);

        $this->post(route('service-logs.store'), [
            'vehicle_id' => $vehicle->id,
            'service_date' => now()->toDateString(),
            'odometer_reading' => 85000,
            'next_service_km' => 7000,
            'service_type' => 'Moy almashtirish',
            'products' => [['id' => $oil->id, 'quantity' => 3.75, 'unit_price' => 60000]],
            // 3.75 × 60 000 = 225 000 — to'rt xil usulda to'landi
            'cash_amount' => 100000,
            'card_amount' => 50000,
            'click_amount' => 25000,
            'payme_amount' => 50000,
        ])->assertRedirect();

        $log = $vehicle->serviceLogs()->with(['products', 'payments'])->firstOrFail();

        // Avval integer ustun 3.75 ni 4 ga yaxlitlab yozardi
        $this->assertEquals(3.75, (float) $log->products->first()->pivot->quantity);
        $this->assertEquals(6.25, (float) $oil->fresh()->stock_quantity);
        $this->assertEquals(225000, (float) $log->total_amount);
        $this->assertSame('paid', $log->payment_status);
        $this->assertEqualsCanonicalizing(['cash', 'card', 'click', 'payme'], $log->payments->pluck('payment_method')->all());
    }

    public function test_payme_payment_can_be_recorded_against_a_debt(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $this->actingAs($user);
        $vehicle = $this->vehicleFor($workshop);
        $oil = $this->oilWithStock($workshop, 5);

        $this->post(route('service-logs.store'), [
            'vehicle_id' => $vehicle->id,
            'service_date' => now()->toDateString(),
            'odometer_reading' => 10000,
            'next_service_km' => 5000,
            'service_type' => 'Servis',
            'products' => [['id' => $oil->id, 'quantity' => 1, 'unit_price' => 60000]],
            'is_credit' => true,
        ]);

        $log = $vehicle->serviceLogs()->firstOrFail();
        $this->assertSame('credit', $log->payment_type);

        $this->post(route('payments.store'), [
            'service_log_id' => $log->id,
            'amount' => 60000,
            'payment_date' => now()->toDateString(),
            'payment_method' => 'payme',
        ])->assertRedirect(route('service-logs.show', $log));

        $this->assertSame('paid', $log->fresh()->payment_status);
    }

    public function test_usd_products_are_offered_at_their_uzs_price_in_the_till(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $vehicle = $this->vehicleFor($workshop);
        Product::create([
            'workshop_id' => $workshop->id,
            'name' => 'Mobil 1 0W-40',
            'unit' => 'litr',
            'currency' => 'USD',
            'selling_price_usd' => 5,
            'exchange_rate' => 12850,
            'stock_quantity' => 20,
        ]);

        $this->actingAs($user)->get(route('vehicles.show', $vehicle))
            ->assertOk()
            // Avval kassa 5 dollarni "5 so'm" deb ko'rsatardi
            ->assertInertia(fn ($page) => $page->where('products.0.selling_price', fn ($price) => (float) $price === 64250.0));
    }

    public function test_salaries_are_scoped_to_the_current_workshop(): void
    {
        [$director, $workshop] = $this->createDirectorWithWorkshop();

        // Boshqa ustaxona va uning xodimi
        $otherOwner = User::factory()->create();
        $otherOwner->assignRole('director');
        $otherWorkshop = Workshop::create(['user_id' => $otherOwner->id, 'name' => 'Begona', 'phone' => '+998900000001', 'trial_ends_at' => now()->addDays(30)]);
        $otherBranch = Branch::create(['workshop_id' => $otherWorkshop->id, 'name' => 'Begona filial']);
        $stranger = User::factory()->create(['branch_id' => $otherBranch->id, 'salary' => 3000000, 'name' => 'Begona Usta']);
        $stranger->assignRole('employee');
        $foreignSalary = Salary::create([
            'user_id' => $stranger->id, 'workshop_id' => $otherWorkshop->id, 'branch_id' => $otherBranch->id,
            'amount' => 3000000, 'month' => now()->format('Y-m'), 'payment_date' => now(), 'payment_method' => 'cash',
        ]);

        $this->actingAs($director)->get(route('salaries.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('employees', fn ($employees) => collect($employees)->pluck('id')->doesntContain($stranger->id)));

        $this->actingAs($director)->get(route('salaries.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('salaries.total', 0));

        $this->actingAs($director)->get(route('salaries.show', $foreignSalary))->assertForbidden();

        $this->actingAs($director)->post(route('salaries.store'), [
            'user_id' => $stranger->id,
            'amount' => 1000,
            'month' => now()->format('Y-m'),
            'payment_date' => now()->toDateString(),
            'payment_method' => 'cash',
        ])->assertForbidden();
    }

    public function test_till_only_offers_and_sells_stock_of_the_vehicle_branch(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $this->actingAs($user);
        $own = Branch::create(['workshop_id' => $workshop->id, 'name' => 'A filial']);
        $other = Branch::create(['workshop_id' => $workshop->id, 'name' => 'B filial']);

        $client = $workshop->clients()->create(['name' => 'Aziz', 'phone' => '+998901112233', 'branch_id' => $own->id]);
        $vehicle = Vehicle::create(['client_id' => $client->id, 'plate_number' => '01 A 111 AA', 'make' => 'Cobalt']);

        $ownOil = $this->oilWithStock($workshop, 10);
        $ownOil->update(['branch_id' => $own->id]);
        $foreignOil = $this->oilWithStock($workshop, 10);
        $foreignOil->update(['branch_id' => $other->id]);

        $this->get(route('vehicles.show', $vehicle))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('products', fn ($products) => collect($products)->pluck('id')->all() === [$ownOil->id]));

        $this->post(route('service-logs.store'), [
            'vehicle_id' => $vehicle->id,
            'service_date' => now()->toDateString(),
            'odometer_reading' => 1000,
            'next_service_km' => 5000,
            'service_type' => 'Servis',
            'products' => [['id' => $foreignOil->id, 'quantity' => 1, 'unit_price' => 60000]],
        ])->assertSessionHasErrors('error');

        $this->assertEquals(10, (float) $foreignOil->fresh()->stock_quantity);
        $this->assertSame(0, $vehicle->serviceLogs()->count());
    }

    public function test_dashboard_renders_with_financial_stats(): void
    {
        [$user, $workshop] = $this->createDirectorWithWorkshop();

        $this->actingAs($user)->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard')
                ->has('stats.monthly_cogs')
                ->has('stats.total_debt')
                ->has('recentServiceLogs')
                ->has('upcomingReminders'));
    }
}
