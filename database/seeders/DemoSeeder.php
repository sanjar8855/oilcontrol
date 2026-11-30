<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Category;
use App\Models\Client;
use App\Models\Expense;
use App\Models\Product;
use App\Models\Salary;
use App\Models\ServiceLog;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\Workshop;
use App\Services\ReminderService;
use App\Services\StockMovementService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

/**
 * FAQAT TEST/SINOV UCHUN (standart seed'da chaqirilmaydi). Bitta demo ustaxona: 2 filial, har bir rol uchun foydalanuvchi, ombor (FIFO kirim bilan),
 * mijozlar, servislar (to'lov/nasiya), xarajat va maosh. Hamma narsa haqiqiy servislar
 * orqali yaratiladi — shuning uchun ombor qoldig'i, tannarx va eslatmalar izchil chiqadi.
 *
 * Barcha parollar: "password".
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password');
        $user = fn (string $name, string $phone, string $role, ?int $branchId = null, array $extra = []) => tap(
            User::create([
                'name' => $name,
                'phone' => $phone,
                'password' => $password,
                'branch_id' => $branchId,
                'email_verified_at' => now(),
                'telegram_verified_at' => now(),
                ...$extra,
            ]),
            fn (User $u) => $u->assignRole($role),
        );

        // ---------------------------------------------------------------- Foydalanuvchilar va ustaxona
        // Superadmin SuperAdminSeeder'da yaratiladi
        $director = $user('Sardor Toshmatov', '+998901234567', 'director', null, ['position' => 'Direktor']);

        $workshop = Workshop::create([
            'user_id' => $director->id,
            'name' => 'Universal Avto Servis',
            'owner_name' => $director->name,
            'phone' => '+998901234567',
            'address' => 'Toshkent sh., Yunusobod tumani',
            'subscription_plan' => 'pro',
            'subscription_expires_at' => now()->addYear(),
            'is_active' => true,
        ]);

        $yunusobod = Branch::create(['workshop_id' => $workshop->id, 'name' => 'Yunusobod filiali', 'code' => 'YU-01', 'phone' => '+998712349920', 'address' => "Amir Temur ko'chasi 118", 'is_active' => true]);
        $chilonzor = Branch::create(['workshop_id' => $workshop->id, 'name' => 'Chilonzor filiali', 'code' => 'CH-02', 'phone' => '+998712774010', 'address' => "Bunyodkor shoh ko'chasi 42", 'is_active' => true]);

        $user('Aziz Rahmonov', '+998905555001', 'manager', $yunusobod->id, ['position' => 'Menejer', 'salary' => 6000000, 'hire_date' => now()->subYear()]);
        $user('Jamshid Karimov', '+998905555011', 'employee', $yunusobod->id, ['position' => 'Usta', 'salary' => 4500000, 'hire_date' => now()->subMonths(8)]);
        $user('Bobur Aliyev', '+998905555002', 'manager', $chilonzor->id, ['position' => 'Menejer', 'salary' => 6000000, 'hire_date' => now()->subMonths(10)]);
        $user('Rustam Usmonov', '+998905555022', 'employee', $chilonzor->id, ['position' => 'Usta', 'salary' => 4000000, 'hire_date' => now()->subMonths(4)]);

        // Servislar (StockMovementService, payments) auth()->id() dan foydalanadi
        Auth::login($director);

        // ---------------------------------------------------------------- Kategoriyalar va ta'minotchi
        $category = fn (string $name, string $type) => Category::create(['workshop_id' => $workshop->id, 'name' => $name, 'type' => $type, 'is_active' => true]);
        $oils = $category('Motor moylari', 'product');
        $filters = $category('Filtrlar', 'product');
        $fluids = $category('Suyuqliklar', 'product');
        foreach (['Ijara', 'Kommunal', 'Ish haqi', 'Boshqa'] as $name) {
            $category($name, 'expense');
        }

        $supplier = Supplier::create(['workshop_id' => $workshop->id, 'name' => 'Oil Hub Distribyutor', 'contact_person' => 'Botir', 'phone' => '+998977001122', 'is_active' => true]);

        // ---------------------------------------------------------------- Ombor: [nomi, kategoriya, birlik, kirim, sotuv, kirim miqdori, minimal]
        $stock = new StockMovementService();
        $catalog = [
            ['Shell Helix HX7 10W-40 (quyma)', $oils, 'litr', 52000, 65000, 60, 15],
            ['Mobil Super 3000 5W-40 (quyma)', $oils, 'litr', 68000, 85000, 40, 10],
            ['Lukoil Genesis 5W-30 (4 L kanistr)', $oils, 'dona', 290000, 360000, 12, 4],
            ['Moy filtri Cobalt / Lacetti', $filters, 'dona', 18000, 30000, 30, 8],
            ['Havo filtri Cobalt', $filters, 'dona', 25000, 40000, 3, 5],
            ['Antifriz G12 qizil (quyma)', $fluids, 'litr', 18000, 28000, 50, 10],
        ];

        $products = [];
        foreach ([$yunusobod, $chilonzor] as $branch) {
            foreach ($catalog as [$name, $cat, $unit, $buy, $sell, $qty, $min]) {
                $product = Product::create([
                    'workshop_id' => $workshop->id,
                    'branch_id' => $branch->id,
                    'category_id' => $cat->id,
                    'supplier_id' => $supplier->id,
                    'name' => $name,
                    'unit' => $unit,
                    'currency' => 'UZS',
                    'purchase_price' => $buy,
                    'purchase_price_uzs' => $buy,
                    'selling_price' => $sell,
                    'selling_price_uzs' => $sell,
                    'stock_quantity' => 0,
                    'min_stock_level' => $min,
                    'is_active' => true,
                    'track_inventory' => true,
                ]);
                // Ikki partiya: eskisi arzonroq — FIFO tannarxini ko'rsatish uchun
                $stock->recordIncoming($product->id, round($qty * 0.4, 2), null, round($buy * 0.95), 'UZS', notes: 'Demo: 1-partiya');
                $stock->recordIncoming($product->id, round($qty * 0.6, 2), null, $buy, 'UZS', notes: 'Demo: 2-partiya');
                $products[$branch->id][$name] = $product->fresh();
            }
        }

        // ---------------------------------------------------------------- Mijozlar, avtomobillar va servislar
        $clients = [
            // [filial, ism, telefon, telegram?, marka, model, raqam, kunlik km, [[necha kun oldin, probeg, oraliq, [[mahsulot, miqdor]], ish haqi, to'lov usuli => summa | 'credit']]]
            [$yunusobod, 'Abbos Karimov', '+998901111111', true, 'Cobalt', '1.5 AT', '01 A 777 AA', 45, [
                [95, 78000, 5000, [['Shell Helix HX7 10W-40 (quyma)', 3.75], ['Moy filtri Cobalt / Lacetti', 1]], 50000, ['cash' => null]],
                [12, 83400, 5000, [['Shell Helix HX7 10W-40 (quyma)', 3.75], ['Moy filtri Cobalt / Lacetti', 1], ['Havo filtri Cobalt', 1]], 60000, ['click' => null]],
            ]],
            [$yunusobod, 'Dilshod Tursunov', '+998902222222', true, 'Gentra', '1.5', '01 B 456 DE', 120, [
                [20, 156000, 7000, [['Mobil Super 3000 5W-40 (quyma)', 4], ['Moy filtri Cobalt / Lacetti', 1]], 50000, ['cash' => 200000, 'credit' => true]],
            ]],
            [$chilonzor, 'Nodira Rahimova', '+998903333333', false, 'Tracker', '1.2 Turbo', '01 D 321 HI', 30, [
                [6, 41000, 8000, [['Lukoil Genesis 5W-30 (4 L kanistr)', 1], ['Antifriz G12 qizil (quyma)', 5.5]], 80000, ['card' => null]],
            ]],
            [$chilonzor, 'Sardor Aliyev', '+998904444444', true, 'Spark', '1.0', '01 E 654 JK', 60, []],
        ];

        $reminders = app(ReminderService::class);

        foreach ($clients as [$branch, $name, $phone, $linked, $make, $model, $plate, $dailyKm, $visits]) {
            $client = Client::create([
                'workshop_id' => $workshop->id,
                'branch_id' => $branch->id,
                'name' => $name,
                'phone' => $phone,
                'telegram_id' => $linked ? (string) random_int(100000000, 999999999) : null,
                'telegram_linked_at' => $linked ? now()->subMonth() : null,
                'locale' => 'uz',
            ]);
            $client->getOrCreateTelegramLinkToken();

            $vehicle = Vehicle::create([
                'client_id' => $client->id,
                'make' => $make,
                'model' => $model,
                'year' => random_int(2017, 2024),
                'plate_number' => $plate,
                'avg_monthly_km' => $dailyKm * 30,
            ]);

            foreach ($visits as [$daysAgo, $odometer, $interval, $items, $labor, $paymentPlan]) {
                $log = ServiceLog::create([
                    'vehicle_id' => $vehicle->id,
                    'branch_id' => $branch->id,
                    'service_date' => now()->subDays($daysAgo)->toDateString(),
                    'odometer_reading' => $odometer,
                    'next_service_km' => $interval,
                    'avg_monthly_km' => $dailyKm * 30,
                    'service_type' => 'Moy almashtirish',
                    'labor_cost' => $labor,
                    'currency' => 'UZS',
                    'payment_type' => isset($paymentPlan['credit']) ? 'credit' : 'cash',
                    'due_date' => isset($paymentPlan['credit']) ? now()->addDays(10)->toDateString() : null,
                ]);

                foreach ($items as [$productName, $qty]) {
                    $product = $products[$branch->id][$productName];
                    $price = (float) $product->selling_price_uzs;
                    $log->products()->attach($product->id, ['quantity' => $qty, 'unit_price' => $price, 'total_price' => $qty * $price]);
                    $stock->recordOutgoing($product->id, $qty, 'ServiceLog', $log->id, "Demo servis: {$plate}");
                }

                $log->load('products')->calculateTotal();

                // null summa = qolgan hammasi shu usulda to'landi
                foreach ($paymentPlan as $method => $amount) {
                    if ($method === 'credit') {
                        continue;
                    }
                    $log->addPayment((float) ($amount ?? $log->remaining_amount), $method, "Demo to'lov");
                }

                $reminders->recalculateForVehicle($vehicle->id);
            }
        }

        // ---------------------------------------------------------------- Xarajat va maosh (joriy oy)
        foreach ([
            [$yunusobod, 'Ijara', 'Filial ijarasi', 8000000, 'Bank'],
            [$yunusobod, 'Kommunal', 'Elektr energiyasi', 650000, 'Click'],
            [$chilonzor, 'Ijara', 'Filial ijarasi', 6500000, 'Bank'],
            [$chilonzor, 'Boshqa', 'Ehtiyot qism uchun javon', 900000, 'Naqd'],
        ] as [$branch, $cat, $title, $amount, $method]) {
            Expense::create([
                'workshop_id' => $workshop->id,
                'branch_id' => $branch->id,
                'category' => $cat,
                'title' => $title,
                'amount' => $amount,
                'expense_date' => now()->startOfMonth()->addDays(2)->toDateString(),
                'payment_method' => $method,
            ]);
        }

        $master = User::where('phone', '+998905555011')->first();
        Salary::create([
            'user_id' => $master->id,
            'workshop_id' => $workshop->id,
            'branch_id' => $master->branch_id,
            'amount' => $master->salary,
            'bonus' => 500000,
            'deduction' => 0,
            'month' => now()->subMonth()->format('Y-m'),
            'payment_date' => now()->subMonth()->endOfMonth()->toDateString(),
            'payment_method' => 'cash',
            'paid_by' => $director->id,
        ]);

        Auth::logout();
    }
}
