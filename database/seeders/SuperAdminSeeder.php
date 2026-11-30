<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Platforma administratori. U orqali kirib "Kompaniyalar → Yangi kompaniya"
 * bo'limida real ustaxona va uning direktori yaratiladi.
 */
class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::firstOrCreate(
            ['phone' => '+998937058855'],
            [
                'name' => 'SuperAdmin',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'telegram_verified_at' => now(),
            ],
        );

        $admin->syncRoles(['superadmin']);
    }
}
