<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Inventory;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Salary;
use App\Models\ServiceLog;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\Workshop;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Demo ma'lumotlar bilan barcha asosiy sahifalar ochilishini tekshiradi
 * (Inertia komponenti mavjud — .tsx — va server xatosiz javob beradi).
 */
class PagesSmokeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->seed(DemoSeeder::class);
    }

    public function test_director_can_open_every_workshop_page(): void
    {
        $director = User::where('phone', '+998901234567')->firstOrFail();
        $workshop = Workshop::where('user_id', $director->id)->firstOrFail();

        $this->actingAs($director)->post(route('inventories.store'), ['notes' => 'smoke']);

        $urls = [
            route('dashboard'),
            route('clients.index'), route('clients.create'), route('clients.show', Client::first()), route('clients.edit', Client::first()),
            route('vehicles.index'), route('vehicles.create'), route('vehicles.show', Vehicle::first()), route('vehicles.show', [Vehicle::first(), 'sale' => 1]), route('vehicles.edit', Vehicle::first()),
            route('service-logs.index'), route('service-logs.create'), route('service-logs.show', ServiceLog::first()), route('service-logs.edit', ServiceLog::first()),
            route('payments.index'), route('payments.create'), route('payments.create', ['service_log_id' => ServiceLog::where('remaining_amount', '>', 0)->first()]), route('payments.show', Payment::first()),
            route('products.index'), route('products.index', ['stock_status' => 'low']), route('products.create'), route('products.show', Product::first()), route('products.edit', Product::first()),
            route('products.adjust-stock', Product::first()), route('products.bulk-create'), route('products.catalog'), route('products.catalog', ['search' => 'moy']),
            route('inventories.index'), route('inventories.create'), route('inventories.show', Inventory::first()),
            route('suppliers.index'), route('suppliers.create'), route('suppliers.show', Supplier::first()), route('suppliers.edit', Supplier::first()),
            route('categories.index'), route('categories.create'), route('categories.show', $workshop->categories()->first()), route('categories.edit', $workshop->categories()->first()),
            route('expenses.index'), route('expenses.create'), route('expenses.edit', $workshop->expenses()->first()),
            route('salaries.index'), route('salaries.create'), route('salaries.show', Salary::first()), route('salaries.report'),
            route('reports.index'), route('reports.reminders'), route('reports.branches'),
            route('users.index'), route('users.create'), route('users.show', $director), route('users.edit', $director),
            route('branches.index'), route('branches.create'), route('branches.edit', $workshop->branches()->first()),
            route('car-makes.index'),
            route('profile.edit'),
        ];

        foreach ($urls as $url) {
            $this->actingAs($director)->get($url)->assertOk();
        }
    }

    public function test_superadmin_platform_pages_open(): void
    {
        $admin = User::where('phone', '+998937058855')->firstOrFail();
        $workshop = Workshop::firstOrFail();
        $globalProduct = \App\Models\GlobalProduct::firstOrFail();

        foreach ([
            route('workshops.index'), route('workshops.create'), route('workshops.show', $workshop), route('workshops.edit', $workshop),
            route('workshops.switch.index'),
            route('global-products.index'), route('global-products.index', ['search' => 'filtr']), route('global-products.create'), route('global-products.edit', $globalProduct), route('global-products.bulk-create'),
            route('global-categories.index'),
        ] as $url) {
            $this->actingAs($admin)->get($url)->assertOk();
        }
    }

    public function test_employee_sees_only_permitted_pages(): void
    {
        $employee = User::where('phone', '+998905555011')->firstOrFail();

        $this->actingAs($employee)->get(route('dashboard'))->assertOk();
        $this->actingAs($employee)->get(route('service-logs.create'))->assertOk();
        $this->actingAs($employee)->get(route('reports.index'))->assertForbidden();
    }

    public function test_public_pages_open(): void
    {
        $this->get('/')->assertOk();
        $this->get('/ru')->assertOk();
        $this->get(route('login'))->assertOk();
        $this->get(route('register'))->assertOk();
        $this->get(route('miniapp'))->assertOk();
    }
}
