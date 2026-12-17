<?php

namespace Database\Seeders;

use App\Models\CarModel;
use App\Models\GlobalProduct;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Global mahsulotlarni avtomobil modellariga bog'laydi (car_model_global_products).
 * CarModelFilterLinkSeeder ni to'ldiradi: u bog'lay olmagan filtrlar va
 * suyuqliklar (motor moyi, ATF, mexanik quti moyi) shu yerda bog'lanadi.
 *
 * 1) FILTRLAR — aniq nom bo'yicha qo'lda tekshirilgan ro'yxat (FILTERS).
 *    Faqat yetkazib beruvchi nomida model aniq ko'rsatilgan va bu internet
 *    kataloglari bilan zid kelmagan hollar. Noaniqlari ("HYUNDAI", "BYD",
 *    "GAC AION 2024", "LADA") ataylab bog'lanmagan.
 *
 * 2) MOTOR MOYI — modelga zavod tavsiya qilgan SAE yopishqoqlik (OILS) va
 *    minimal API sinf bo'yicha. API sinfi ko'rsatilmagan moylar o'tkaziladi
 *    (Castrol Edge, Mobil 1 kabi brendlarda ko'pincha bo'sh).
 *    Elektromobillar (moy hajmi < 2.5 L yoki bo'sh) o'tkazib yuboriladi.
 *
 * 3) ATF Dexron VI — GM 6 bosqichli avtomat qutili modellar (ATF_DEX6).
 * 4) Mexanik quti moyi 75W-90 / 80W-90 GL-4 — Daewoo/GM va Lada MKPP (MT_GEAR).
 *
 * MIQDOR (pivot quantity, mahsulot birligida):
 *   unit=litr          → kerakli litr
 *   dona + hajm ma'lum → ceil(kerakli litr / hajm)
 *   dona + hajm noma'lum → 1
 *   dona, hajmi kerakligidan 2 barobardan katta (bochka, 20L kanistra) → bog'lanmaydi
 *   hajmi ≥ 200 L (bochka), birligidan qat'i nazar → bog'lanmaydi
 *
 * IDEMPOTENT: syncWithoutDetaching — qo'lda qo'shilgan bog'lanishlar o'chmaydi.
 *
 *   php artisan db:seed --class=Database\\Seeders\\CarModelCompatibilitySeeder
 */
class CarModelCompatibilitySeeder extends Seeder
{
    /** [mahsulot nomi (aniq), [[marka, model], ...]] */
    private const FILTERS = [
        // ---------- Chevrolet ----------
        ['VF 328 TAHOE', [['Chevrolet', 'Tahoe']]],
        ['MF 048 CAPTIVA 2, CAPTIVA 3.0L, TAHOE, TRAVERSE', [['Chevrolet', 'Tahoe']]],
        // Labo — Damas bilan bir xil 0.8 F8CV dvigatel
        ['MF 003 MATIZ, DAMAS', [['Chevrolet', 'Labo']]],
        ['EPSENT Oil-Filter DF874 SILVER Damas, Tico, Matiz', [['Chevrolet', 'Labo']]],
        ['EPSENT Oil-Filter DF875 PREMIUM Damas, Tico, Matiz', [['Chevrolet', 'Labo']]],
        ['KEXMAN 1101 Moy filtr Damas, Matiz', [['Chevrolet', 'Damas'], ['Chevrolet', 'Matiz'], ['Chevrolet', 'Labo']]],
        // Wulsgen raqamlari XATO ro'yxati bilan bir xil (wf324 = VF 324 EQUINOX)
        ['Wulsgen Salon filtr cf401', [['Chevrolet', 'Nexia 3']]],
        ['Wulsgen Salon filtr cf411', [['Chevrolet', 'Lacetti'], ['Chevrolet', 'Gentra']]],
        ['Wulsgen Salon filtr cf413 Eqiunox', [['Chevrolet', 'Equinox']]],

        // ---------- Lada ----------
        // SM 101 = 2108-1012005 ("past" filtr): 2108 oilasi, Granta, Vesta, XRAY
        ['MF 020 SAMARA, KALINA', [['Lada (VAZ)', 'Granta'], ['Lada (VAZ)', 'Vesta'], ['Lada (VAZ)', 'XRAY']]],
        // SM 102 = 2105-1012005: klassika va Niva (4x4)
        ['MF 021 VAZ 2101-2107, SAMARA 2, UAZ', [['Lada (VAZ)', 'Niva']]],

        // ---------- BYD ----------
        ['EPSENT Air-Filter AF815 BYD Chazor, Champion', [['BYD', 'Chazor'], ['BYD', 'Song Plus Champion']]],
        ['EPSENT Air-Filter AF817 BYD Song PLUS AWD SILVER', [['BYD', 'Song Plus']]],
        ['EPSENT Air-Filter AF818 BYD Song PLUS AWD PREMIUM', [['BYD', 'Song Plus']]],
        ['EPSENT Oil-Filter DF827 BYD Song PLUS AWD SILVER', [['BYD', 'Song Plus']]],
        ['EPSENT Oil-Filter DF828 BYD Champion Hybrid,Chazor', [['BYD', 'Song Plus Champion'], ['BYD', 'Chazor']]],
        ['EPSENT Cabin-Filter CF819 BYD Song Pro, Song Plus', [['BYD', 'Song Plus']]],
        ['EPSENT Cabin-Filter CF821 BYD Song Pro, Song Plus', [['BYD', 'Song Plus']]],
        ['EPSENT Cabin-Filter CF822 BYD Chazor, Qin Plus', [['BYD', 'Chazor'], ['BYD', 'Qin Plus']]],
        ['EPSENT Cabin-Filter CF823 BYD Song Plus,Pro,Pro,EV', [['BYD', 'Song Plus']]],
        ['EPSENT Cabin-Filter CF824 BYD Song Plus,Pro,Pro,EV', [['BYD', 'Song Plus']]],
        ['EPSENT Cabin-Filter CF825 BYD Yuan (Up, Plus), E2', [['BYD', 'Yuan Up']]],
        ['EPSENT Cabin-Filter CF826 BYD Yuan (Up, Plus), E2', [['BYD', 'Yuan Up']]],

        // ---------- Li Auto ----------
        ['VF 338 LIXIANG LI 9, 7, 6', [['Li Auto (Lixiang)', 'L6'], ['Li Auto (Lixiang)', 'L7'], ['Li Auto (Lixiang)', 'L9']]],
        ['EPSENT Air-Filter AF812 LIXIANG L6,7,8,9 SILVER', self::LI_ALL],
        ['EPSENT Air-Filter AF813 LIXIANG L6,7,8,9 PREMIUM', self::LI_ALL],
        ['EPSENT Oil-Filter DF814 LIXIANG L6,7,8,9 SILVER', self::LI_ALL],
        ['MF 035 MERCEDES, BMW, AUDI, LI L9, JETOUR X70', [['Li Auto (Lixiang)', 'L9']]],
        ['EPSENT Cabin-Filter CF808 LIXIANG L6 L7 PREMIUM', [['Li Auto (Lixiang)', 'L6'], ['Li Auto (Lixiang)', 'L7']]],
        ['EPSENT Cabin-Filter CF809 LIXIANG L6 L7 SILVER', [['Li Auto (Lixiang)', 'L6'], ['Li Auto (Lixiang)', 'L7']]],
        ['EPSENT Cabin-Filter CF810 LIXIANG L8 L9 PREMIUM', [['Li Auto (Lixiang)', 'L8'], ['Li Auto (Lixiang)', 'L9']]],
        ['EPSENT Cabin-Filter CF811 LIXIANG L8 L9 SILVER', [['Li Auto (Lixiang)', 'L8'], ['Li Auto (Lixiang)', 'L9']]],
        ['CF 402 LIXIANG L8, L9', [['Li Auto (Lixiang)', 'L8'], ['Li Auto (Lixiang)', 'L9']]],

        // ---------- Deepal / Leapmotor / Zeekr / Hongqi ----------
        // Havo (dvigatel) filtri faqat range-extender versiyalarida bor
        ['VF 354 DEEPAL SL03, S07, S7', [['Deepal', 'SL03 (EREV)'], ['Deepal', 'S07 (EREV)']]],
        ['EPSENT Air-Filter AF829 LEAP MOTOR C01-C10 PREMIUM', [['Leapmotor', 'C10 (REEV)']]],
        ['EPSENT Air-Filter AF830 LEAP MOTOR C11-C16 PREMIUM', [['Leapmotor', 'C11'], ['Leapmotor', 'C16']]],
        ['EPSENT Cabin-Filter CF831 LEAP MOTOR C11-C16 PREM', [['Leapmotor', 'C11'], ['Leapmotor', 'C16']]],
        ['EPSENT Cabin-Filter CF832 LEAP MOTOR C11-C16 SILV', [['Leapmotor', 'C11'], ['Leapmotor', 'C16']]],
        ['EPSENT Cabin-Filter CF837 ZEEKR 001,007 PREMIUM', [['Zeekr', '001'], ['Zeekr', '007']]],
        ['EPSENT Cabin-Filter CF838 ZEEKR 001,007 SILVER', [['Zeekr', '001'], ['Zeekr', '007']]],
        ['CF 403 HONGQI H5, HS5', [['Hongqi', 'H5'], ['Hongqi', 'HS5']]],
    ];

    private const LI_ALL = [
        ['Li Auto (Lixiang)', 'L6'], ['Li Auto (Lixiang)', 'L7'],
        ['Li Auto (Lixiang)', 'L8'], ['Li Auto (Lixiang)', 'L9'],
    ];

    /**
     * Motor moyi: [marka, model|null (= markaning barcha ICE modellari), yopishqoqliklar, minimal API harfi].
     * Minimal API: 'G' — eski karbyurator/injektor dvigatellar, 'L' — 2000-yillar,
     * 'N' — zamonaviy turbo/GDI (SN va undan yuqori).
     * Model bo'yicha qator marka qatoridan ustun turadi.
     */
    private const OILS = [
        // Chevrolet / Daewoo (GM Uzbekistan)
        ['Chevrolet', 'Nexia 1', ['5W-30', '5W-40', '10W-40', '15W-40'], 'G'],
        ['Chevrolet', 'Nexia 2', ['5W-30', '5W-40', '10W-40', '15W-40'], 'G'],
        ['Chevrolet', 'Damas', ['5W-30', '5W-40', '10W-40', '15W-40'], 'G'],
        ['Chevrolet', 'Labo', ['5W-30', '5W-40', '10W-40', '15W-40'], 'G'],
        ['Chevrolet', 'Matiz', ['5W-30', '5W-40', '10W-40', '15W-40'], 'G'],
        ['Chevrolet', 'Lacetti', ['5W-30', '5W-40', '10W-40'], 'L'],
        ['Chevrolet', 'Cobalt', ['5W-30', '5W-40'], 'N'],     // dexos2
        ['Chevrolet', 'Gentra', ['5W-30', '5W-40'], 'N'],
        ['Chevrolet', 'Nexia 3', ['5W-30', '5W-40'], 'N'],
        ['Chevrolet', 'Spark', ['5W-30', '5W-40'], 'N'],
        ['Chevrolet', 'Malibu', ['5W-30'], 'L'],               // 2.4 LE9
        ['Chevrolet', 'Captiva', ['5W-30'], 'L'],
        ['Chevrolet', null, ['0W-20', '5W-30'], 'N'],         // Malibu 2, Tracker, Onix, Equinox, Monza, TrailBlazer, Tahoe (dexos1)

        ['BYD', null, ['0W-20', '5W-30'], 'N'],               // DM-i / DM-p gibridlar
        ['Changan', null, ['0W-20', '5W-30'], 'N'],           // Blue Whale
        ['GAC', null, ['0W-20', '5W-30'], 'N'],
        ['Chery', null, ['5W-30', '5W-40'], 'N'],
        ['Jetour', null, ['5W-30', '5W-40'], 'N'],
        ['Haval', null, ['5W-30', '5W-40'], 'N'],
        ['Soueast', null, ['5W-30', '5W-40'], 'N'],
        ['Dongfeng', null, ['5W-30', '5W-40'], 'N'],
        ['Geely', null, ['0W-20', '5W-30'], 'N'],
        ['MG', null, ['0W-20', '5W-30'], 'N'],
        ['Hongqi', null, ['0W-20', '5W-30'], 'N'],
        // Range-extender dvigatellar — past yopishqoqlik
        ['Deepal', null, ['0W-20'], 'N'],
        ['Leapmotor', null, ['0W-20'], 'N'],
        ['Li Auto (Lixiang)', null, ['0W-20'], 'N'],
        ['Aito', null, ['0W-20'], 'N'],
        ['Voyah', null, ['5W-30'], 'N'],                    // Free 1.5T REEV: 4 L 5W-30 SN+ (servis kitobi)

        ['Hyundai', null, ['0W-20', '5W-20', '5W-30'], 'N'],
        ['Kia', null, ['0W-20', '5W-20', '5W-30'], 'N'],
        ['Toyota', null, ['0W-20', '5W-30'], 'N'],
        ['Lada (VAZ)', null, ['5W-30', '5W-40', '10W-40'], 'L'],
        ['Volkswagen', null, ['5W-30', '5W-40'], 'N'],
        ['Skoda', null, ['5W-30', '5W-40'], 'N'],
        ['Mercedes-Benz', null, ['0W-40', '5W-30', '5W-40'], 'N'],
    ];

    /** Benzinli moylar bog'lanmaydigan modellar (dizel / alohida yechim). */
    private const OIL_EXCLUDE = [['Mercedes-Benz', 'Sprinter']];

    /** Dizel yuk mashinalari: HD moylar (API CF-4 va yuqori). */
    private const HD_OILS = [['Isuzu', null, ['10W-40', '15W-40']]];

    /** GM 6T30/6T40/6T45 va GF6 avtomat qutilari — Dexron VI. [marka, model, qisman almashtirish litri] */
    private const ATF_DEX6 = [
        ['Chevrolet', 'Cobalt', 4], ['Chevrolet', 'Gentra', 4], ['Chevrolet', 'Nexia 3', 4],
        ['Chevrolet', 'Malibu', 4], ['Chevrolet', 'Captiva', 4], ['Chevrolet', 'Tracker', 4],
        ['Chevrolet', 'Onix', 4],
    ];

    /** Mexanik quti (sinxronizatorli) — 75W-90 / 80W-90 GL-4. [marka, model, litr] */
    private const MT_GEAR = [
        ['Chevrolet', 'Nexia 1', 2], ['Chevrolet', 'Nexia 2', 2], ['Chevrolet', 'Nexia 3', 2],
        ['Chevrolet', 'Cobalt', 2], ['Chevrolet', 'Lacetti', 2], ['Chevrolet', 'Gentra', 2],
        ['Chevrolet', 'Spark', 2], ['Chevrolet', 'Matiz', 2], ['Chevrolet', 'Damas', 2],
        ['Chevrolet', 'Labo', 2],
        ['Lada (VAZ)', 'Granta', 2.2], ['Lada (VAZ)', 'Vesta', 2.2], ['Lada (VAZ)', 'XRAY', 2.2],
        ['Lada (VAZ)', 'Niva', 1.6],
    ];

    /**
     * Antifriz (tayyor, G12/G12+/G13, ≤ −40 °C): [marka, model|null]. Miqdor — modelning
     * antifriz min hajmi. Konsentratlar, −35 °C lar va marka-maxsus (Hyundai) antifrizlar kirmaydi.
     */
    private const COOLANT_G12 = [['Voyah', null]];

    /** Turi bo'sh mahsulotlar uchun kategoriya → product_type (tadbirkor qo'shgan, avto-sinxronlangan). */
    private const CATEGORY_TYPES = [
        3 => 'motor_oil_pc', 9 => 'air_filter', 26 => 'air_filter',
        11 => 'oil_filter', 17 => 'cabin_filter', 16 => 'atf',
    ];

    private const ATF_CATEGORY_ID = 16;

    /** "Antifriz" global kategoriyasi — undagi barcha mahsulotlar barcha moshinalarga bog'lanadi. */
    private const ANTIFREEZE_CATEGORY_ID = 10;

    public function run(): void
    {
        $this->normalizeUntyped();

        $plan = $this->plan();

        DB::transaction(function () use ($plan) {
            foreach ($plan as $productId => $models) {
                GlobalProduct::find($productId)->carModels()->syncWithoutDetaching($models);
            }
        });

        $pairs = array_sum(array_map('count', $plan));
        $this->command?->info("✅ Moslik: {$pairs} ta bog'lanish, ".count($plan).' ta mahsulot.');
    }

    /**
     * Qaysi mahsulot qaysi modelga qanday miqdorda bog'lanishini hisoblaydi (bazaga yozmaydi).
     *
     * @return array<int, array<int, array{quantity: float}>> product_id => [car_model_id => pivot]
     */
    public function plan(): array
    {
        $models = CarModel::with('carMake')->get();
        $byKey = $models->keyBy(fn ($m) => $m->carMake->name.'|'.$m->name);
        // XATO brendidagi mahsulotlar kerak emas — hech qaysi moshinaga bog'lanmaydi
        $products = GlobalProduct::where('is_active', true)
            ->withoutXato()
            ->get();
        $plan = [];

        $add = function (GlobalProduct $p, CarModel $m, float $qty) use (&$plan) {
            $plan[$p->id][$m->id] = ['quantity' => $qty];
        };

        // 1) Filtrlar
        $byName = $products->keyBy(fn ($p) => trim($p->name));
        foreach (self::FILTERS as [$name, $targets]) {
            $product = $byName->get($name);
            if (! $product) {
                $this->command?->warn("   Filtr topilmadi: {$name}");

                continue;
            }
            foreach ($targets as [$make, $model]) {
                if ($m = $byKey->get($make.'|'.$model)) {
                    $add($product, $m, 1);
                }
            }
        }

        // 2) Motor moyi (yengil)
        $pcOils = $products->where('product_type', 'motor_oil_pc');
        foreach ($models as $m) {
            $capacity = (float) $m->oil_capacity_liters;
            if ($capacity < 2.5 || $this->isExcluded($m)) {
                continue;
            }
            $rule = $this->ruleFor($m);
            if (! $rule) {
                continue;
            }
            [$viscosities, $minApi] = $rule;
            foreach ($pcOils as $oil) {
                if (! in_array($oil->viscosity, $viscosities, true) || ! $this->apiAtLeast($oil, $minApi)) {
                    continue;
                }
                if (($qty = $this->quantity($oil, $capacity)) !== null) {
                    $add($oil, $m, $qty);
                }
            }
        }

        // Dizel yuk mashinalari
        $hdOils = $products->where('product_type', 'motor_oil_hd');
        foreach (self::HD_OILS as [$make, , $viscosities]) {
            foreach ($models->filter(fn ($m) => $m->carMake->name === $make) as $m) {
                foreach ($hdOils as $oil) {
                    if (in_array($oil->viscosity, $viscosities, true)
                        && preg_match('/C[F-K]-4/', (string) $oil->api_spec.' '.$oil->name)
                        && ($qty = $this->quantity($oil, (float) $m->oil_capacity_liters)) !== null) {
                        $add($oil, $m, $qty);
                    }
                }
            }
        }

        // 3) ATF Dexron VI
        $dex6 = $products->filter(fn ($p) => in_array($p->product_type, ['atf', 'transmission_oil'], true)
            && preg_match('/DEX(TRON|RON)?[\s-]*(VI|6)\b|DX[\s-]*(VI|6)\b/i', $p->name)
            && ! preg_match('/CVT/i', $p->name));
        foreach (self::ATF_DEX6 as [$make, $model, $liters]) {
            if ($m = $byKey->get($make.'|'.$model)) {
                foreach ($dex6 as $p) {
                    if (($qty = $this->quantity($p, $liters)) !== null) {
                        $add($p, $m, $qty);
                    }
                }
            }
        }

        // 4) MKPP moyi GL-4
        $gear = $products->filter(fn ($p) => $p->product_type === 'transmission_oil'
            && in_array($p->viscosity, ['75W-90', '80W-90'], true)
            && str_contains((string) $p->api_spec, 'GL-4'));
        foreach (self::MT_GEAR as [$make, $model, $liters]) {
            if ($m = $byKey->get($make.'|'.$model)) {
                foreach ($gear as $p) {
                    if (($qty = $this->quantity($p, $liters)) !== null) {
                        $add($p, $m, $qty);
                    }
                }
            }
        }

        // 5) Antifriz G12/G13
        $coolants = $products->filter(fn ($p) => $p->product_type === 'coolant'
            && preg_match('/\bG-?1[23]\b/i', $p->name)
            && ! preg_match('/CONCENTRATE|KONSENTRAT|-35/i', $p->name));
        foreach (self::COOLANT_G12 as [$make, $model]) {
            foreach ($models->filter(fn ($m) => $m->carMake->name === $make && ($model === null || $m->name === $model)) as $m) {
                $liters = (float) $m->antifreeze_capacity_min_liters;
                if ($liters <= 0) {
                    continue;
                }
                foreach ($coolants as $p) {
                    if (($qty = $this->quantity($p, $liters)) !== null) {
                        $add($p, $m, $qty);
                    }
                }
            }
        }

        // 6) Antifriz kategoriyasidagi barcha mahsulotlar → barcha moshinalar (miqdor — antifriz min hajmi)
        $antifreezes = $products->where('global_category_id', self::ANTIFREEZE_CATEGORY_ID);
        foreach ($models as $m) {
            $liters = (float) $m->antifreeze_capacity_min_liters;
            if ($liters <= 0) {
                continue;
            }
            foreach ($antifreezes as $p) {
                if (($qty = $this->quantity($p, $liters)) !== null) {
                    $add($p, $m, $qty);
                }
            }
        }

        return $plan;
    }

    /**
     * product_type bo'sh mahsulotlarga kategoriyadan tur, nomidan SAE yopishqoqlik
     * va hajm (litr) qo'yadi. Moy kategoriyasiga tushib qolgan ATF lar ATF ga o'tkaziladi.
     */
    private function normalizeUntyped(): void
    {
        $fixed = 0;
        $products = GlobalProduct::where(fn ($q) => $q->whereNull('product_type')->orWhere('product_type', ''))->get();

        foreach ($products as $p) {
            $type = self::CATEGORY_TYPES[$p->global_category_id] ?? null;
            if (! $type) {
                continue;
            }
            if ($type === 'motor_oil_pc' && preg_match('/\bATF\b/i', $p->name)) {
                $type = 'atf';
                $p->global_category_id = self::ATF_CATEGORY_ID;
            }
            $p->product_type = $type;

            if (! $p->viscosity && preg_match('/\b(\d{1,2}W)-?(\d{2})\b/i', $p->name, $m) && $type === 'motor_oil_pc') {
                $p->viscosity = strtoupper($m[1]).'-'.$m[2];
            }
            if (! $p->volume_liters && preg_match('/\b(\d+(?:[.,]\d+)?)\s?L\b/i', $p->name, $m)) {
                $p->volume_liters = (float) str_replace(',', '.', $m[1]);
            }
            if (! $p->api_spec && preg_match('/\bAPI\s+(S[GJLMNPQ])\b/i', $p->name, $m)) {
                $p->api_spec = strtoupper($m[1]);
            }

            $p->save();
            $fixed++;
        }

        $this->command?->info("   Turi bo'sh {$fixed} ta mahsulotga tur/yopishqoqlik qo'yildi.");
    }

    private function isExcluded(CarModel $m): bool
    {
        foreach (self::OIL_EXCLUDE as [$make, $model]) {
            if ($m->carMake->name === $make && $m->name === $model) {
                return true;
            }
        }

        return false;
    }

    /** @return array{0: array<int, string>, 1: string}|null */
    private function ruleFor(CarModel $m): ?array
    {
        $makeRule = null;
        foreach (self::OILS as [$make, $model, $visc, $api]) {
            if ($make !== $m->carMake->name) {
                continue;
            }
            if ($model === $m->name) {
                return [$visc, $api];
            }
            if ($model === null) {
                $makeRule = [$visc, $api];
            }
        }

        return $makeRule;
    }

    /** API benzin sinfi (SG..SQ) minimaldan past emasmi. Sinf ko'rsatilmagan bo'lsa — o'tkaziladi. */
    private function apiAtLeast(GlobalProduct $oil, string $min): bool
    {
        $text = strtoupper((string) $oil->api_spec.' '.$oil->name);
        // "SM/SN", "SN/CF", "API SG" kabi; "SQ" ham
        if (! preg_match_all('/(?<![A-Z])S([GJLMNPQ])(?![A-Z])/', $text, $mm)) {
            return true;
        }

        return max($mm[1]) >= $min;
    }

    /** Pivot miqdori mahsulot birligida; bog'lash mantiqsiz bo'lsa null. */
    private function quantity(GlobalProduct $p, float $liters): ?float
    {
        // Bochkalar (200 L va undan katta) moshinaga bog'lanmaydi — XATO brendida turadi
        if ((float) $p->volume_liters >= 200) {
            return null;
        }
        if ($p->unit === 'litr') {
            return round($liters, 2);
        }
        $volume = (float) $p->volume_liters;
        if ($volume <= 0) {
            return 1;
        }
        if ($volume > $liters * 2) {
            return null;
        }

        return (float) ceil(round($liters / $volume, 2));
    }
}
