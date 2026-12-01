<?php

namespace App\Actions;

use App\Models\User;
use App\Models\Workshop;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Yangi ustaxona egasini ro'yxatdan o'tkazadi: director roli, yangi workshop,
 * 30 kunlik bepul sinov va majburiy o'quv sikli. Sayt va xodimlar mini app'i
 * ikkalasi ham shuni chaqiradi.
 */
class RegisterWorkshopOwner
{
    public function handle(string $name, string $phone, string $password): User
    {
        $user = DB::transaction(function () use ($name, $phone, $password) {
            $user = User::create([
                'name' => $name,
                'phone' => $phone,
                'password' => Hash::make($password),
            ]);

            $user->assignRole('director');

            Workshop::create([
                'user_id' => $user->id,
                'name' => $name . ' Ustaxonasi',
                'owner_name' => $name,
                'phone' => '', // Keyinchalik profil orqali to'ldiradi
                'subscription_plan' => 'free',
                'subscription_expires_at' => now()->addDays(30), // 30 kunlik bepul sinov
                'is_active' => true,
                'onboarding_step' => 'products',
            ]);

            return $user;
        });

        event(new Registered($user));

        return $user;
    }
}
