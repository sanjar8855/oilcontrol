<?php

namespace Tests\Feature;

use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesTestWorkshop;
use Tests\TestCase;

/** Davlat raqami har doim katta harflarda va probelsiz saqlanadi. */
class PlateNumberNormalizationTest extends TestCase
{
    use RefreshDatabase;
    use CreatesTestWorkshop;

    public function test_plate_number_is_uppercased_and_stripped_of_spaces(): void
    {
        [, $workshop] = $this->createDirectorWithWorkshop();
        $client = $workshop->clients()->create(['name' => 'Test', 'phone' => '+998900000000']);

        $vehicle = Vehicle::create(['client_id' => $client->id, 'plate_number' => " 01 a\u{00A0}123 bc ", 'make' => 'Nexia']);

        $this->assertSame('01A123BC', $vehicle->fresh()->plate_number);
    }

    public function test_whitespace_only_plate_number_becomes_empty(): void
    {
        [, $workshop] = $this->createDirectorWithWorkshop();
        $client = $workshop->clients()->create(['name' => 'Test', 'phone' => '+998900000001']);

        $vehicle = Vehicle::create(['client_id' => $client->id, 'plate_number' => '  ', 'make' => 'Nexia']);

        $this->assertSame('', $vehicle->fresh()->plate_number);
    }
}
