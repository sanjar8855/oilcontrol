<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * php artisan migrate:fresh --seed
 *
 * Faqat platforma ma'lumotnomalari — kompaniya, mijoz va savdolar YO'Q:
 *  1. Rollar va huquqlar
 *  2. Avto markalari/modellari (moy va antifriz hajmi bilan)
 *  3. Global mahsulot katalogi + filtrlarning avtomobillarga bog'lanishi
 *  4. Onboarding uchun boshlang'ich mahsulotlar
 *  5. Superadmin
 *
 * Kirish: superadmin  +998937058855 / password
 * Keyin: Kompaniyalar → Yangi kompaniya (direktor login/paroli shu yerda beriladi).
 *
 * Sinov uchun to'liq demo ustaxona kerak bo'lsa (testlar shuni ishlatadi):
 *   php artisan db:seed --class=DemoSeeder
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            CarModelSeeder::class,
            GlobalCatalogSeeder::class,
            CarModelFilterLinkSeeder::class,
            GlobalProductTestSeeder::class,
            SuperAdminSeeder::class,
        ]);

        $this->command?->info('Tayyor. Superadmin: +998937058855 / password');
    }
}
