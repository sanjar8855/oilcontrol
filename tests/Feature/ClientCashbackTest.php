<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Payment;
use App\Models\ServiceLog;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\Support\SignsTelegramInitData;
use Tests\TestCase;

class ClientCashbackTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;
    use SignsTelegramInitData;

    private User $user;
    private Client $client;
    private Vehicle $vehicle;
    private \App\Models\Product $product;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => true])]);

        [$this->user, $workshop] = $this->createDirectorWithWorkshop();
        $this->client = $workshop->clients()->create(['name' => 'Ali', 'phone' => '+998900000000']);
        $this->vehicle = Vehicle::create(['client_id' => $this->client->id, 'plate_number' => '01A123AA', 'make' => 'Nexia']);
        $this->product = $workshop->products()->create([
            'name' => 'Moy 5W-30', 'unit' => 'litr', 'purchase_price' => 50000, 'selling_price' => 25000,
            'stock_quantity' => 100, 'is_active' => true, 'track_inventory' => false,
        ]);
    }

    /** 4 × 25 000 = 100 000 so'mlik savdo */
    private function sell(array $payment): \Illuminate\Testing\TestResponse
    {
        return $this->actingAs($this->user)->post(route('service-logs.store'), [
            'vehicle_id' => $this->vehicle->id,
            'service_date' => now()->toDateString(),
            'odometer_reading' => 1000,
            'next_service_km' => 6000,
            'service_type' => 'Servis',
            'products' => [['id' => $this->product->id, 'quantity' => 4, 'unit_price' => 25000]],
            ...$payment,
        ]);
    }

    public function test_default_percent_is_ten_and_paid_sale_earns_cashback(): void
    {
        $this->sell(['cash_amount' => 60000, 'card_amount' => 40000])->assertSessionHasNoErrors();

        $this->assertEquals(10000, (float) $this->client->fresh()->cashback_balance);
        $this->assertDatabaseCount('client_cashback_transactions', 2);
    }

    public function test_credit_part_earns_only_when_debt_is_paid(): void
    {
        $this->sell(['cash_amount' => 40000, 'is_credit' => true])->assertSessionHasNoErrors();
        $this->assertEquals(4000, (float) $this->client->fresh()->cashback_balance);

        $log = ServiceLog::firstOrFail();
        $this->actingAs($this->user)->post(route('payments.store'), [
            'service_log_id' => $log->id, 'amount' => 60000, 'payment_date' => now()->toDateString(), 'payment_method' => 'cash',
        ])->assertSessionHasNoErrors();

        $this->assertEquals(10000, (float) $this->client->fresh()->cashback_balance);
    }

    public function test_cashback_can_pay_part_of_sale_and_does_not_earn_on_itself(): void
    {
        $this->client->forceFill(['cashback_balance' => 15000])->save();

        $this->sell(['cashback_amount' => 15000, 'cash_amount' => 85000])->assertSessionHasNoErrors();

        $log = ServiceLog::firstOrFail();
        $this->assertEquals('paid', $log->payment_status);
        $this->assertDatabaseHas('payments', ['service_log_id' => $log->id, 'payment_method' => 'cashback', 'amount' => 15000]);
        // 15 000 − 15 000 + 10% × 85 000
        $this->assertEquals(8500, (float) $this->client->fresh()->cashback_balance);
    }

    public function test_cashback_can_close_the_whole_sale(): void
    {
        $this->client->forceFill(['cashback_balance' => 120000])->save();

        $this->sell(['cashback_amount' => 100000])->assertSessionHasNoErrors();

        $this->assertEquals('paid', ServiceLog::firstOrFail()->payment_status);
        $this->assertEquals(20000, (float) $this->client->fresh()->cashback_balance);
    }

    public function test_cannot_spend_more_than_balance(): void
    {
        $this->client->forceFill(['cashback_balance' => 5000])->save();

        $this->sell(['cashback_amount' => 6000, 'cash_amount' => 94000])->assertSessionHasErrors('cashback_amount');

        $this->assertDatabaseCount('service_logs', 0);
        $this->assertEquals(5000, (float) $this->client->fresh()->cashback_balance);
    }

    public function test_cannot_spend_more_than_sale_total(): void
    {
        $this->client->forceFill(['cashback_balance' => 200000])->save();

        $this->sell(['cashback_amount' => 150000])->assertSessionHasErrors();

        $this->assertDatabaseCount('service_logs', 0);
        $this->assertEquals(200000, (float) $this->client->fresh()->cashback_balance);
    }

    public function test_deleting_payment_and_service_reverts_cashback(): void
    {
        $this->client->forceFill(['cashback_balance' => 10000])->save();
        $this->sell(['cashback_amount' => 10000, 'cash_amount' => 90000])->assertSessionHasNoErrors();
        $this->assertEquals(9000, (float) $this->client->fresh()->cashback_balance);

        $cash = Payment::where('payment_method', 'cash')->firstOrFail();
        $this->actingAs($this->user)->delete(route('payments.destroy', $cash))->assertSessionHasNoErrors();
        $this->assertEquals(0, (float) $this->client->fresh()->cashback_balance);

        $this->actingAs($this->user)->delete(route('service-logs.destroy', ServiceLog::firstOrFail()))->assertSessionHasNoErrors();
        $this->assertEquals(10000, (float) $this->client->fresh()->cashback_balance);
        $this->assertDatabaseCount('client_cashback_transactions', 0);
    }

    public function test_workshop_percent_is_used_and_zero_disables(): void
    {
        $this->actingAs($this->user)->put(route('workshop-settings.update'), ['cashback_percent' => 5])->assertSessionHasNoErrors();
        $this->sell(['cash_amount' => 100000])->assertSessionHasNoErrors();
        $this->assertEquals(5000, (float) $this->client->fresh()->cashback_balance);

        $this->actingAs($this->user)->put(route('workshop-settings.update'), ['cashback_percent' => 0])->assertSessionHasNoErrors();
        $this->sell(['cash_amount' => 100000])->assertSessionHasNoErrors();
        $this->assertEquals(5000, (float) $this->client->fresh()->cashback_balance);
    }

    public function test_settings_page_is_for_director_only(): void
    {
        $this->actingAs($this->user)->get(route('workshop-settings.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('WorkshopSettings/Edit')->where('settings.cashback_percent', 10));

        $employee = User::factory()->create();
        $employee->assignRole('employee');
        $this->actingAs($employee)->get(route('workshop-settings.edit'))->assertForbidden();
    }

    public function test_pos_vehicles_include_cashback_balance(): void
    {
        $this->client->forceFill(['cashback_balance' => 7000])->save();

        $this->actingAs($this->user)->get(route('service-logs.create'))
            ->assertInertia(fn ($page) => $page->where('vehicles.0.cashback_balance', 7000)->where('vehicles.0.cashback_percent', 10));
    }

    public function test_discount_instead_of_cashback_earns_nothing_even_when_debt_is_paid(): void
    {
        // Mini app "Chegirma 10%": 100 000 − 10 000 = 90 000, cashback yig'ilmaydi
        $this->sell(['discount_amount' => 10000, 'earns_cashback' => false, 'cash_amount' => 50000, 'is_credit' => true])->assertSessionHasNoErrors();

        $log = ServiceLog::firstOrFail();
        $this->assertEquals(90000, (float) $log->total_amount);
        $this->assertFalse($log->earns_cashback);

        $this->actingAs($this->user)->post(route('payments.store'), [
            'service_log_id' => $log->id, 'amount' => 40000, 'payment_date' => now()->toDateString(), 'payment_method' => 'cash',
        ])->assertSessionHasNoErrors();

        $this->assertEquals(0, (float) $this->client->fresh()->cashback_balance);
        $this->assertDatabaseCount('client_cashback_transactions', 0);
    }

    public function test_sale_without_flag_still_earns_cashback(): void
    {
        $this->sell(['cash_amount' => 100000])->assertSessionHasNoErrors();

        $this->assertTrue(ServiceLog::firstOrFail()->earns_cashback);
        $this->assertEquals(10000, (float) $this->client->fresh()->cashback_balance);
    }

    public function test_receipt_mentions_cashback_and_garage_api_returns_balance(): void
    {
        $this->client->forceFill(['telegram_id' => '555'])->save();

        $this->sell(['cash_amount' => 40000, 'card_amount' => 60000])->assertSessionHasNoErrors();

        Http::assertSent(fn ($request) => str_contains($request['text'] ?? '', '+10 000') && str_contains($request['text'] ?? '', 'Jami cashback'));

        $this->getJson('/api/miniapp/garage', ['X-Telegram-Init-Data' => $this->signedInitData(config('services.telegram.bot_token'), 555)])
            ->assertOk()
            ->assertJsonPath('clients.0.cashback_balance', 10000)
            ->assertJsonPath('clients.0.cashback_percent', 10)
            ->assertJsonPath('clients.0.cashback_history.0.type', 'earn')
            ->assertJsonPath('clients.0.cashback_history.0.amount', 6000);
    }

    public function test_debt_payment_notifies_client_about_cashback(): void
    {
        $this->client->forceFill(['telegram_id' => '555'])->save();
        $this->sell(['cash_amount' => 40000, 'is_credit' => true])->assertSessionHasNoErrors();

        $this->actingAs($this->user)->post(route('payments.store'), [
            'service_log_id' => ServiceLog::firstOrFail()->id, 'amount' => 60000, 'payment_date' => now()->toDateString(), 'payment_method' => 'card',
        ])->assertSessionHasNoErrors();

        Http::assertSent(fn ($request) => str_contains($request['text'] ?? '', "To'lov qabul qilindi") && str_contains($request['text'] ?? '', '+6 000'));
    }
}
