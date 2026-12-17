<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Reminder;
use App\Models\ServiceLog;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\ReminderService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

/** Mashinaning o'rtacha yurishi o'zgarsa, oxirgi servis eslatmalari yangi qiymat bilan qayta quriladi. */
class VehicleAvgKmRecalculatesRemindersTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    public function test_changing_avg_daily_km_rebuilds_pending_reminders(): void
    {
        $this->withoutVite();
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => true])]);
        Carbon::setTestNow('2026-12-17 12:00:00');

        /** @var User $user */
        [$user, $workshop] = $this->createDirectorWithWorkshop();
        $client = $workshop->clients()->create(['name' => 'Ali', 'phone' => '+998900000000', 'telegram_id' => '555']);
        $vehicle = Vehicle::create(['client_id' => $client->id, 'plate_number' => '01A123AA', 'make' => 'Nexia', 'avg_monthly_km' => 6000]);
        $log = ServiceLog::create([
            'vehicle_id' => $vehicle->id, 'service_date' => '2026-12-17', 'odometer_reading' => 26600,
            'next_service_km' => 6000, 'avg_monthly_km' => 6000, 'service_type' => 'Servis', 'total_amount' => 0,
        ]);
        app(ReminderService::class)->recalculateForVehicle($vehicle->id);
        $this->assertSame('2026-12-18', Reminder::orderBy('scheduled_date')->first()->scheduled_date->toDateString());

        $this->actingAs($user)->put(route('vehicles.update', $vehicle), [
            'client_id' => $client->id, 'make' => 'Nexia', 'plate_number' => '01A123AA', 'avg_daily_km' => 150,
        ])->assertSessionHasNoErrors();

        $this->assertSame(4500, $log->fresh()->avg_monthly_km);
        // 6000 / 4500 → 2 oy → 2027-02-17; eslatmalar 30/14/7 kun oldin
        $this->assertSame(
            ['2027-01-18', '2027-02-03', '2027-02-10'],
            Reminder::where('status', 'pending')->orderBy('scheduled_date')->get()->map(fn ($r) => $r->scheduled_date->toDateString())->all()
        );
    }
}
