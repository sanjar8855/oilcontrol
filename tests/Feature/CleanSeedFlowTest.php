<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Client;
use App\Models\GlobalProduct;
use App\Models\ServiceLog;
use App\Models\User;
use App\Models\Workshop;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Standart seed: faqat ma'lumotnomalar + superadmin. Real ish shu yerdan boshlanadi:
 * superadmin kompaniya ochadi → direktor kiradi → katalogdan mahsulot bog'laydi.
 */
class CleanSeedFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_seed_has_catalog_but_no_companies_or_sales(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(0, Workshop::count());
        $this->assertSame(0, Branch::count());
        $this->assertSame(0, Client::count());
        $this->assertSame(0, ServiceLog::count());
        $this->assertGreaterThan(0, GlobalProduct::count());
        $this->assertSame(['superadmin'], User::where('phone', '+998937058855')->firstOrFail()->getRoleNames()->all());
    }

    public function test_superadmin_creates_a_real_company_and_its_director_can_work(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::where('phone', '+998937058855')->firstOrFail();

        // Kompaniyasiz superadmin tanlash sahifasiga yo'naltiriladi
        $this->actingAs($admin)->get(route('dashboard'))->assertRedirect(route('workshops.switch.index'));

        $this->actingAs($admin)->post(route('workshops.store'), [
            'name' => 'Real Moyxona',
            'phone' => '+998901000000',
            'subscription_plan' => 'start',
            'is_active' => true,
            'director_name' => 'Real Direktor',
            'director_phone' => '+998901000001',
            'director_password' => 'Secret-pass-2026',
        ])->assertRedirect();

        $director = User::where('phone', '+998901000001')->firstOrFail();
        $this->assertTrue($director->hasRole('director'));

        $catalogItem = GlobalProduct::firstOrFail();
        $this->actingAs($director)->post(route('products.copy-from-catalog'), [
            'items' => [['global_product_id' => $catalogItem->id, 'purchase_price' => 50000, 'selling_price' => 65000, 'stock_quantity' => 20.5, 'min_stock_level' => 5]],
        ])->assertSessionHasNoErrors()->assertRedirect(route('products.index'));

        $product = Workshop::where('user_id', $director->id)->firstOrFail()->products()->firstOrFail();
        $this->assertSame($catalogItem->id, $product->global_product_id);
        $this->assertEquals(20.5, (float) $product->stock_quantity);

        $this->actingAs($director)->get(route('products.index'))->assertOk();
    }
}
