<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Reminder;
use App\Models\ServiceLog;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

/** Mini app kassasi: "Keyingi servisgacha" 0 — faqat savdo (dolivka), probeg va eslatmalarga tegmaydi. */
class SaleOnlyServiceLogTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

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
        $this->client = $workshop->clients()->create(['name' => 'Ali', 'phone' => '+998900000000', 'telegram_id' => '555']);
        $this->vehicle = Vehicle::create(['client_id' => $this->client->id, 'plate_number' => '01A123AA', 'make' => 'Nexia']);
        $this->product = $workshop->products()->create([
            'name' => 'Moy 5W-30', 'unit' => 'litr', 'purchase_price' => 50000, 'selling_price' => 25000,
            'stock_quantity' => 100, 'is_active' => true, 'track_inventory' => false,
        ]);
    }

    private function sell(int $nextKm, int $odometer, string $date): \Illuminate\Testing\TestResponse
    {
        return $this->actingAs($this->user)->post(route('service-logs.store'), [
            'vehicle_id' => $this->vehicle->id,
            'service_date' => $date,
            'odometer_reading' => $odometer,
            'next_service_km' => $nextKm,
            'avg_monthly_km' => 1000,
            'service_type' => $nextKm ? 'Servis' : 'Savdo',
            'products' => [['id' => $this->product->id, 'quantity' => 1, 'unit_price' => 25000]],
            'cash_amount' => 25000,
        ]);
    }

    public function test_zero_interval_is_saved_and_does_not_touch_reminders_or_latest_service(): void
    {
        $this->sell(5000, 120000, now()->subDay()->toDateString())->assertSessionHasNoErrors();
        $service = ServiceLog::firstOrFail();
        $remindersBefore = Reminder::where('status', 'pending')->orderBy('id')->get(['service_log_id', 'scheduled_date'])->toArray();
        $this->assertNotEmpty($remindersBefore);

        $this->sell(0, 120000, now()->toDateString())->assertSessionHasNoErrors();

        $this->assertDatabaseHas('service_logs', ['next_service_km' => 0, 'service_type' => 'Savdo']);
        // Eslatmalar hali ham haqiqiy servis bo'yicha, bugunga eslatma yo'q
        $this->assertSame($remindersBefore, Reminder::where('status', 'pending')->orderBy('id')->get(['service_log_id', 'scheduled_date'])->toArray());
        $this->assertSame($service->id, $this->vehicle->fresh()->latestService->id);

        // Kassada taklif qilinadigan probeg ham haqiqiy servisdan olinadi
        $this->actingAs($this->user)->get(route('service-logs.create'))
            ->assertInertia(fn ($page) => $page
                ->where('vehicles.0.suggested_odometer_reading', 125000)
                ->where('vehicles.0.last_odometer_reading', 120000));
    }

    public function test_receipt_has_no_next_service_line_for_sale_only(): void
    {
        $this->sell(0, 0, now()->toDateString())->assertSessionHasNoErrors();

        Http::assertSent(fn ($request) => str_contains($request['text'] ?? '', 'Kvitansiya')
            && !str_contains($request['text'], 'Keyingi servis'));
    }

    public function test_interval_between_one_and_999_is_rejected(): void
    {
        $this->sell(500, 1000, now()->toDateString())->assertSessionHasErrors('next_service_km');
        $this->assertDatabaseCount('service_logs', 0);
    }
}
