<?php

namespace Tests\Feature;

use App\Models\GlobalProduct;
use Database\Seeders\GlobalCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GlobalCatalogUzsPriceTest extends TestCase
{
    use RefreshDatabase;

    public function test_usd_price_converts_to_rounded_sum(): void
    {
        // 7.24 $ × 12 084.47 = 87 491.56 → 100 so'mga yaxlitlanadi
        $this->assertSame(87500.0, GlobalProduct::usdToUzs(7.24));
    }

    public function test_seeder_stores_every_catalog_price_in_sum(): void
    {
        $this->seed(GlobalCatalogSeeder::class);

        $this->assertSame(0, GlobalProduct::where('currency', 'USD')->count());
        $enoc = GlobalProduct::where('sku', 'EN-001.001')->firstOrFail();
        $this->assertSame('UZS', $enoc->currency);
        $this->assertEquals(87500, $enoc->recommended_price);
    }
}
