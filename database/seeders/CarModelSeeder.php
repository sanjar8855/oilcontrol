<?php

namespace Database\Seeders;

use App\Models\CarMake;
use Illuminate\Database\Seeder;

class CarModelSeeder extends Seeder
{
    /**
     * O'zbekistonda aktiv sotuvdagi avtomobil turlari, markasi bo'yicha guruhlangan.
     * Har bir tur uchun taxminiy texnik xizmat ko'rsatuv ma'lumotlari:
     * [motor moyi hajmi (litr), antifriz min (litr), antifriz max (litr)].
     * Bu qiymatlar odatiy servis kitobchalariga asoslangan taxminiy son bo'lib,
     * "Avto markalari" sahifasida har bir marka/model uchun alohida tahrirlash mumkin.
     */
    private const CAR_MODELS_BY_MAKE = [
        'Chevrolet' => [
            'Cobalt' => [3.2, 5.7, 6.0],
            'Nexia 1' => [3.5, 6.0, 6.5],
            'Nexia 2' => [3.8, 5.0, 7.0],
            'Nexia 3' => [3.5, 6.5, 7.0],
            'Malibu' => [4.7, 7.0, 7.5],
            'Malibu 2' => [4.5, 7.5, 8.0],
            'Spark' => [2.8, 5.0, 5.5],
            'Matiz' => [2.8, 4.5, 5.0],
            'Damas' => [2.8, 5.0, 5.5],
            'Labo' => [2.8, 5.0, 5.5],
            'Lacetti' => [3.8, 6.5, 7.0],
            'Gentra' => [3.5, 6.5, 7.0],
            'Onix' => [3.2, 5.7, 6.2],
            'Tracker' => [4.2, 6.5, 7.0],
            'Captiva' => [5.0, 7.5, 8.5],
            'Monza' => [3.2, 6.0, 6.5],
            'Equinox' => [4.7, 7.0, 7.5],
            'TrailBlazer' => [4.7, 9.0, 10.0],
        ],
        'BYD' => [
            'Song Plus' => [4.0, 7.0, 8.0],
            'Song Plus Champion' => [4.0, 7.0, 8.0],
            'Chazor' => [4.0, 7.0, 8.0],
            'Yuan Up' => [3.5, 6.0, 7.0],
            'Qin Plus' => [3.7, 6.5, 7.0],
            'Han' => [null, 8.0, 9.0],
            'Tang' => [5.5, 9.0, 10.0],
            'Seal' => [null, 9.0, 9.5],
        ],
        'Kia' => [
            'K5' => [4.6, 7.0, 7.5],
            'Sportage' => [4.6, 8.0, 8.5],
            'Sorento' => [5.6, 9.0, 9.5],
            'Seltos' => [4.3, 6.5, 7.0],
            'Cerato (K3)' => [4.3, 6.5, 7.0],
            'Carnival' => [5.6, 9.0, 9.5],
        ],
        'Chery' => [
            'Tiggo 4' => [3.2, 6.0, 6.5],
            'Tiggo 7 Pro' => [4.5, 7.0, 7.5],
            'Tiggo 8 Pro' => [4.7, 8.0, 8.5],
            'Arrizo 5' => [3.5, 6.5, 7.0],
            'Arrizo 6' => [4.0, 7.0, 7.5],
        ],
        'Haval' => [
            'Jolion' => [4.3, 7.0, 7.5],
            'M6' => [3.7, 6.5, 7.0],
            'F7' => [4.5, 7.5, 8.0],
            'H6' => [4.5, 7.5, 8.5],
        ],
        'Hyundai' => [
            'Elantra' => [3.8, 6.4, 7.0],
            'Tucson' => [4.3, 8.0, 9.0],
            'Santa Fe' => [5.9, 9.0, 10.0],
            'Sonata' => [4.5, 7.0, 7.5],
            'Accent' => [3.3, 6.0, 6.5],
        ],
        'Lada (VAZ)' => [
            'Granta' => [3.5, 7.4, 7.8],
            'Vesta' => [3.5, 7.5, 8.0],
            'Niva' => [3.8, 9.8, 10.5],
            'XRAY' => [3.5, 7.5, 8.0],
        ],
        'Toyota' => [
            'Camry' => [4.5, 7.0, 7.5],
            'Corolla' => [4.2, 6.0, 6.5],
            'RAV4' => [4.8, 7.0, 7.5],
            'Highlander' => [5.7, 8.0, 9.0],
            'Land Cruiser Prado' => [6.5, 9.0, 10.0],
            'Land Cruiser' => [7.9, 13.0, 14.0],
        ],
        'Jetour' => [
            'X70' => [4.5, 7.0, 7.5],
            'X70 Plus' => [4.5, 7.0, 7.5],
            'X90' => [4.7, 7.5, 8.0],
            'X90 Plus' => [4.7, 7.5, 8.0],
            'X95' => [4.7, 7.5, 8.0],
            'Dashing' => [4.5, 7.0, 7.5],
        ],
        // Yuk transporti — moy va antifriz hajmi yengil avtodan ancha katta
        'Isuzu' => [
            'ELF (2.5T)' => [7.0, 10.0, 11.0],
            'NPR (5T)' => [11.0, 15.0, 17.0],
            'NQR (5T)' => [11.0, 15.0, 17.0],
            'FVR (10T)' => [24.0, 25.0, 30.0],
            'Avtobus' => [11.0, 15.0, 17.0],
        ],
        // ---- Qo'shimcha markalar (2026-12) ----
        // Elektromobillar (EV) uchun motor moyi yo'q (null); antifriz — batareya/
        // elektromotor sovutish tizimi hajmi. EREV/PHEV — benzin motor moyi bilan.
        'GAC' => [
            'GS3 Emzoom' => [4.0, 6.5, 7.0],
            'Emkoo' => [4.5, 7.0, 7.5],
            'GS8' => [5.0, 8.0, 8.5],
            'M6' => [4.5, 7.0, 7.5],      // 1.5T (Emkoo bilan bir xil dvigatel)
            'M8' => [5.0, 8.0, 8.5],
            'Aion S' => [null, 6.0, 7.0],
            'Aion Y Plus' => [null, 6.0, 7.0],
            'Aion V' => [null, 7.0, 8.0],
            'Aion LX Plus' => [null, 8.0, 9.0],
            'Hyptec HT' => [null, 8.0, 9.0],
        ],
        'Volkswagen' => [
            'Polo' => [3.6, 5.5, 6.0],
            'Jetta' => [4.0, 6.0, 6.5],
            'Passat' => [5.7, 7.5, 8.0],
            'Tiguan' => [5.7, 7.5, 8.5],
            'Teramont' => [5.7, 8.5, 9.5],
            'Touareg' => [7.0, 10.0, 11.0],
            'ID.3' => [null, 6.0, 7.0],
            'ID.4' => [null, 7.0, 8.0],
            'ID.6' => [null, 7.5, 8.5],
            'ID.Unyx' => [null, 7.0, 8.0],
        ],
        'Deepal' => [
            'SL03 (EV)' => [null, 7.0, 8.0],
            'SL03 (EREV)' => [3.8, 8.0, 9.0],
            'S07 (EV)' => [null, 7.5, 8.5],
            'S07 (EREV)' => [3.8, 8.5, 9.5],
            'S05' => [3.8, 8.0, 9.0],
            'L07' => [3.8, 8.5, 9.5],
            'G318' => [4.5, 10.0, 11.0],
        ],
        'Changan' => [
            'Alsvin' => [3.8, 6.0, 6.5],
            'Eado Plus' => [4.0, 6.5, 7.0],
            'CS35 Plus' => [4.0, 6.5, 7.0],
            'CS55 Plus' => [4.2, 7.0, 7.5],
            'CS75 Plus' => [4.5, 7.5, 8.0],
            'X5 Plus' => [4.2, 7.0, 7.5],
            'UNI-K' => [5.0, 8.0, 8.5],
            'UNI-T' => [4.2, 7.0, 7.5],
            'UNI-V' => [4.2, 7.0, 7.5],
            'Hunter Plus' => [5.5, 9.0, 10.0],
        ],
        'Leapmotor' => [
            'T03' => [null, 5.0, 6.0],
            'B10' => [null, 7.0, 8.0],
            'C10 (EV)' => [null, 7.5, 8.5],
            'C10 (REEV)' => [4.0, 8.5, 9.5],
            'C11' => [4.0, 8.5, 9.5],
            'C16' => [4.0, 9.0, 10.0],
        ],
        'Hongqi' => [
            'H5' => [5.0, 7.5, 8.0],
            'H9' => [5.5, 9.0, 10.0],
            'HS5' => [5.0, 8.0, 8.5],
            'HS7' => [5.5, 8.5, 9.5],
            'HQ9' => [5.5, 10.0, 11.0],
            'E-HS9' => [null, 10.0, 11.0],
            'EH7' => [null, 8.0, 9.0],
        ],
        'Zeekr' => [
            'X' => [null, 7.0, 8.0],
            '001' => [null, 9.0, 10.0],
            '007' => [null, 8.5, 9.5],
            '7X' => [null, 9.0, 10.0],
            '009' => [null, 10.0, 11.0],
        ],
        'Tesla' => [
            'Model 3' => [null, 10.0, 11.0],
            'Model Y' => [null, 10.0, 11.5],
            'Model S' => [null, 12.0, 13.0],
            'Model X' => [null, 12.5, 13.5],
            'Cybertruck' => [null, 14.0, 16.0],
        ],
        'Dongfeng' => [
            'Shine Max' => [4.2, 7.0, 7.5],
            'Aeolus Shine' => [4.2, 6.5, 7.0],
            'Fengon 580' => [4.2, 7.0, 7.5],
            'Forthing T5 EVO' => [4.5, 7.0, 7.5],
            'Box' => [null, 5.5, 6.5],
            'eπ 007' => [3.8, 8.0, 9.0],
            'eπ 008' => [3.8, 8.5, 9.5],
        ],
        'BMW' => [
            'i3' => [null, 8.0, 9.0],
            'i4' => [null, 8.5, 9.5],
            'i5' => [null, 9.0, 10.0],
            'iX3' => [null, 8.5, 9.5],
        ],
        'MG' => [
            'MG 5' => [4.0, 6.0, 6.5],
            'MG ZS' => [4.2, 6.0, 6.5],
            'MG One' => [4.5, 7.0, 7.5],
            'MG HS' => [4.5, 7.0, 7.5],
            'MG RX5' => [4.5, 7.0, 7.5],
            'MG 7' => [5.0, 7.5, 8.0],
            'MG 4 EV' => [null, 6.5, 7.5],
            'MG ZS EV' => [null, 6.0, 7.0],
        ],
        'Mercedes-Benz' => [
            'C-Class' => [6.5, 8.5, 9.0],
            'E-Class' => [6.5, 9.0, 9.5],
            'S-Class' => [7.5, 10.0, 11.0],
            'GLC' => [6.5, 8.5, 9.5],
            'GLE' => [7.5, 10.0, 11.0],
            'GLS' => [8.0, 11.0, 12.0],
            'G-Class' => [9.0, 12.0, 13.0],
            'EQE' => [null, 10.0, 11.0],
            'EQS' => [null, 11.0, 12.0],
            'Sprinter' => [9.5, 10.0, 11.0],
        ],
        'Skoda' => [
            'Rapid' => [3.6, 5.5, 6.0],
            'Kamiq' => [4.0, 6.0, 6.5],
            'Octavia' => [4.0, 6.5, 7.0],
            'Karoq' => [4.0, 6.5, 7.0],
            'Superb' => [5.7, 7.5, 8.0],
            'Kodiaq' => [5.7, 7.5, 8.5],
        ],
        'Soueast' => [
            'S06' => [4.0, 6.5, 7.0],
            'S07' => [4.2, 7.0, 7.5],
            'S09' => [4.5, 7.5, 8.0],
        ],
        'Aito' => [
            'M5' => [4.5, 9.0, 10.0],
            'M7' => [4.5, 9.5, 10.5],
            'M8' => [4.5, 10.0, 11.0],
            'M9' => [4.5, 10.5, 11.5],
        ],
        'Geely' => [
            'Emgrand' => [4.0, 6.0, 6.5],
            'Coolray' => [4.0, 6.5, 7.0],
            'Atlas Pro' => [4.5, 7.0, 7.5],
            'Starray' => [4.5, 7.0, 7.5],
            'Okavango' => [4.5, 7.0, 7.5],
            'Monjaro' => [5.2, 8.0, 8.5],
            'Tugella' => [5.2, 8.0, 8.5],
            'Preface' => [5.2, 7.5, 8.0],
            'Galaxy L6' => [4.0, 8.0, 9.0],
            'Galaxy L7' => [4.5, 8.5, 9.5],
            'Galaxy E5' => [null, 7.0, 8.0],
            'Geometry C' => [null, 6.0, 7.0],
        ],
        'Li Auto (Lixiang)' => [
            'L6' => [4.3, 9.0, 10.0],
            'L7' => [4.3, 9.5, 10.5],
            'L8' => [4.3, 10.0, 11.0],
            'L9' => [4.3, 10.0, 11.0],
            'MEGA' => [null, 11.0, 12.0],
        ],
        // Voyah Free: EVR (2021–2023) va Free 318 (2024+) — 1.5T range-extender, servis kitobi bo'yicha
        // 4 L 5W-30 API SN+; antifriz (etilenglikol, ≤ −40 °C) hajmi rasmiy manbada yo'q — taxminiy.
        'Voyah' => [
            'Free EVR' => [4.0, 8.0, 10.0],
            'Free 318' => [4.0, 8.0, 10.0],
            'Free EV' => [null, 8.0, 10.0],
        ],
    ];

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Ro'yxatdagi tartib O'zbekiston bozoridagi ommabopligiga mos
        // (Chevrolet eng ko'p sotiladigan marka, keyin BYD, Kia va h.k.)
        $order = 0;

        foreach (self::CAR_MODELS_BY_MAKE as $makeName => $models) {
            $order += 10;
            $make = CarMake::firstOrCreate(['name' => $makeName], ['sort_order' => $order]);

            foreach ($models as $modelName => [$oil, $antifreezeMin, $antifreezeMax]) {
                // firstOrCreate: qayta ishga tushirilganda admin tahrirlagan
                // qiymatlar (hajmlar) ustiga yozilmaydi — faqat yangilari qo'shiladi.
                $make->carModels()->firstOrCreate(
                    ['name' => $modelName],
                    [
                        'oil_capacity_liters' => $oil,
                        'antifreeze_capacity_min_liters' => $antifreezeMin,
                        'antifreeze_capacity_max_liters' => $antifreezeMax,
                    ]
                );
            }
        }
    }
}
