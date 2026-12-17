<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\ServiceLog;
use App\Models\Vehicle;
use App\Services\CashbackService;
use App\Services\ReminderService;
use App\Services\StockMovementService;
use App\Services\TelegramBotService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ServiceLogController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $workshop = $user->currentWorkshop();

        $query = ServiceLog::whereHas('vehicle.client', function ($q) use ($workshop) {
            $q->where('workshop_id', $workshop->id);
        });

        // Branch filtering based on user role
        if (!$user->canAccessAllBranches()) {
            // Manager/Employee can only see their branch's service logs
            $query->where('branch_id', $user->branch_id);
        }

        $serviceLogs = $query->with(['vehicle.client'])
            ->latest('service_date')
            ->paginate(20);

        return Inertia::render('ServiceLogs/Index', [
            'serviceLogs' => $serviceLogs,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create(Request $request): Response
    {
        $user = $request->user();
        $workshop = $user->currentWorkshop();

        // Avtomobillar ro'yxati (mijoz nomi bilan) - branch filtered
        $vehiclesQuery = Vehicle::whereHas('client', function ($query) use ($workshop, $user) {
            $query->where('workshop_id', $workshop->id);

            // Branch filtering
            if (!$user->canAccessAllBranches()) {
                $query->where('branch_id', $user->branch_id);
            }
        });

        $vehicles = $vehiclesQuery
            ->with(['client', 'latestService'])
            ->get()
            ->map(function ($vehicle) use ($workshop) {
                return [
                    'id' => $vehicle->id,
                    'label' => $vehicle->client->name . ' - ' . $vehicle->make . ' ' . $vehicle->model,
                    'make' => $vehicle->make,
                    'model' => $vehicle->model,
                    'avg_monthly_km' => $vehicle->avg_monthly_km,
                    'branch_id' => $vehicle->client->branch_id,
                    'cashback_balance' => (float) $vehicle->client->cashback_balance,
                    'cashback_percent' => (float) $workshop->cashback_percent,
                    'last_odometer_reading' => $vehicle->latestService?->odometer_reading,
                    'suggested_odometer_reading' => $vehicle->latestService
                        ? $vehicle->latestService->odometer_reading + $vehicle->latestService->next_service_km
                        : null,
                ];
            });

        // Mahsulotlar ro'yxati (faqat aktiv) - branch filtered.
        // Hozircha qoldiq hisobga olinmaydi: qoldig'i 0 bo'lsa ham sotish mumkin.
        $productsQuery = $workshop->products()
            ->where('is_active', true);

        // Branch filtering for products
        if (!$user->canAccessAllBranches()) {
            $productsQuery->where('branch_id', $user->branch_id);
        }

        $products = $productsQuery
            ->select('id', 'branch_id', 'category_id', 'global_product_id', 'name', 'selling_price', 'selling_price_uzs', 'selling_price_usd', 'currency', 'exchange_rate', 'stock_quantity', 'unit')
            ->orderBy('name')
            ->get();
        // Yopishqoqlik (0W-20, 5W-30 ...) global katalogdan — mini appda moylarni filtrlash uchun
        $viscosities = \App\Models\GlobalProduct::whereIn('id', $products->pluck('global_product_id')->filter())
            ->whereNotNull('viscosity')
            ->pluck('viscosity', 'id');
        $products->each(function ($product) use ($viscosities) {
            $product->selling_price = $product->getSellingPriceUzs();
            $product->viscosity = $viscosities[$product->global_product_id] ?? null;
        });

        // Mahsulot tanlashda kategoriya bo'yicha guruhlash uchun (mini app)
        $categories = \App\Models\Category::whereIn('id', $products->pluck('category_id')->filter()->unique())
            ->orderBy('name')
            ->get(['id', 'name']);

        // Agar query parametrda vehicle_id berilgan bo'lsa
        $selectedVehicleId = $request->query('vehicle_id');

        return Inertia::render('ServiceLogs/Create', [
            'vehicles' => $vehicles,
            'products' => $products,
            'categories' => $categories,
            'selectedVehicleId' => $selectedVehicleId,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request, ReminderService $reminderService, TelegramBotService $telegramBot, CashbackService $cashbackService): RedirectResponse
    {
        $validated = $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'service_date' => 'required|date',
            'odometer_reading' => 'required|integer|min:0',
            // 0 — "faqat savdo" (dolivka va h.k.): probeg va eslatmalarga ta'sir qilmaydi
            'next_service_km' => ['required', 'integer', 'max:50000', fn ($a, $v, $fail) => ($v == 0 || $v >= 1000) || $fail("Keyingi servisgacha 0 yoki 1 000 – 50 000 km bo'lsin.")],
            'avg_monthly_km' => 'nullable|integer|min:0',
            'service_type' => 'required|string|max:255',
            'cost' => 'nullable|numeric|min:0',
            'labor_cost' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
            'manual_items' => 'nullable|array',
            'manual_items.*.name' => 'required|string|max:255',
            'manual_items.*.quantity' => 'required|numeric|min:0',
            'manual_items.*.unit_price' => 'required|numeric|min:0',
            'products' => 'nullable|array',
            'products.*.id' => 'required|exists:products,id',
            'products.*.quantity' => 'required|numeric|min:0.01',
            'products.*.unit_price' => 'required|numeric|min:0',
            // To'lov maydonlari: naqd va Click alohida-alohida kiritiladi
            'cash_amount' => 'nullable|numeric|min:0',
            'click_amount' => 'nullable|numeric|min:0',
            'card_amount' => 'nullable|numeric|min:0',
            'payme_amount' => 'nullable|numeric|min:0',
            // Mijozning yig'ilgan cashback'idan to'lanadigan qism
            'cashback_amount' => 'nullable|numeric|min:0',
            // false — chegirma sifatida olindi, bu servisdan cashback yig'ilmaydi
            'earns_cashback' => 'nullable|boolean',
            'is_credit' => 'nullable|boolean',
            'due_date' => 'nullable|date|after_or_equal:service_date',
            'currency' => 'nullable|in:USD,UZS',
            'discount_amount' => 'nullable|numeric|min:0',
            'discount_percentage' => 'nullable|numeric|min:0|max:100',
            'is_consignment' => 'nullable|boolean',
            'consignment_percentage' => 'nullable|numeric|min:0|max:100',
        ]);

        $user = $request->user();

        $workshop = $user->currentWorkshop();
        $wasOnboarding = $workshop->onboarding_step === 'sale';

        // Tekshirish: Vehicle shu ustaxonaga tegishli ekanligini
        $vehicle = Vehicle::with('client')->findOrFail($validated['vehicle_id']);
        if ($vehicle->client->workshop_id !== $workshop->id) {
            abort(403);
        }

        // Check branch access for managers/employees
        if (!$user->canAccessAllBranches() && $vehicle->client->branch_id !== $user->branch_id) {
            abort(403);
        }

        // Set branch_id from the vehicle's client branch
        $validated['branch_id'] = $vehicle->client->branch_id;

        // Default qiymatlar
        $validated['currency'] = $validated['currency'] ?? 'UZS';
        $validated['discount_amount'] = $validated['discount_amount'] ?? 0;
        $validated['discount_percentage'] = $validated['discount_percentage'] ?? 0;
        $validated['earns_cashback'] = $validated['earns_cashback'] ?? true;
        $validated['is_consignment'] = $validated['is_consignment'] ?? false;
        $validated['payment_type'] = !empty($validated['is_credit']) ? 'credit' : 'cash';

        // Qo'lda kiritilgan mahsulotlar uchun jami narxni serverda hisoblaymiz
        if (!empty($validated['manual_items'])) {
            $validated['manual_items'] = collect($validated['manual_items'])->map(function ($item) {
                $item['total_price'] = $item['quantity'] * $item['unit_price'];
                return $item;
            })->all();
        }

        $cashbackAmount = round((float) ($validated['cashback_amount'] ?? 0), 2);
        unset($validated['cashback_amount']);
        if ($cashbackAmount > (float) $vehicle->client->cashback_balance + 0.001) {
            return back()->withErrors([
                'cashback_amount' => "Mijozning cashback balansi yetarli emas (balans: " . number_format((float) $vehicle->client->cashback_balance, 0, '.', ' ') . " so'm).",
            ])->withInput();
        }

        DB::beginTransaction();
        try {
            $serviceLog = ServiceLog::create($validated);

            $stockService = new StockMovementService();
            $totalProductsCost = 0;

            // Mahsulotlarni saqlash va FIFO orqali chiqarish
            if (!empty($validated['products'])) {
                foreach ($validated['products'] as $productData) {
                    $product = \App\Models\Product::findOrFail($productData['id']);

                    // Tekshirish: Mahsulot bu workshop'ga tegishli ekanligini
                    if ($product->workshop_id !== $user->currentWorkshop()->id) {
                        abort(403);
                    }

                    // Check branch access for products
                    if (!$user->canAccessAllBranches() && $product->branch_id !== $user->branch_id) {
                        abort(403);
                    }

                    // Mahsulot avtomobil filiali omboridan bo'lishi shart (boshqa filial qoldig'i kamaymasin)
                    if ($product->branch_id && $validated['branch_id'] && $product->branch_id !== $validated['branch_id']) {
                        throw new \RuntimeException("«{$product->name}» boshqa filial omboriga tegishli.");
                    }

                    // Mahsulotni service log'ga biriktirish
                    $totalPrice = $productData['quantity'] * $productData['unit_price'];
                    $serviceLog->products()->attach($product->id, [
                        'quantity' => $productData['quantity'],
                        'unit_price' => $productData['unit_price'],
                        'total_price' => $totalPrice,
                    ]);

                    $totalProductsCost += $totalPrice;

                    // FIFO orqali omborda miqdorni kamaytirish
                    if ($product->track_inventory && $product->stock_quantity < $productData['quantity']) {
                        // Qoldiq yetmasa ham sotamiz: qoldiq manfiyga tushadi, keyingi kirim bilan to'g'rilanadi
                        $product->decrement('stock_quantity', $productData['quantity']);
                    } elseif ($product->track_inventory) {
                        try {
                            $stockService->recordOutgoing(
                                productId: $product->id,
                                quantity: $productData['quantity'],
                                referenceType: 'ServiceLog',
                                referenceId: $serviceLog->id,
                                notes: "Servis: {$serviceLog->service_type} - {$vehicle->make} {$vehicle->model}"
                            );
                        } catch (\Exception $e) {
                            // Agar FIFO xatolik bersa, oddiy decrement ishlatamiz
                            $product->decrement('stock_quantity', $productData['quantity']);
                        }
                    }
                }
            }

            // Total amount ni hisoblash
            $serviceLog->calculateTotal();

            // Cashbackdan to'lov: mijoz balansi va servis jamidan oshmasligi kerak
            if ($cashbackAmount > 0) {
                if ($cashbackAmount > (float) Client::whereKey($vehicle->client_id)->lockForUpdate()->value('cashback_balance') + 0.001) {
                    throw new \RuntimeException("Mijozning cashback balansi yetarli emas.");
                }
                if ($cashbackAmount > (float) $serviceLog->total_amount + 0.001) {
                    throw new \RuntimeException("Cashbackdan to'lov servis summasidan oshmasligi kerak.");
                }
                $serviceLog->addPayment(amount: $cashbackAmount, method: CashbackService::METHOD, notes: "Cashbackdan to'lov");
            }

            // Kassadagi har bir to'lov usuli alohida Payment yozuvi sifatida qayd qilinadi
            $initialPayments = [
                'cash' => ['cash_amount', 'naqd'],
                'card' => ['card_amount', 'karta/terminal'],
                'click' => ['click_amount', 'Click'],
                'payme' => ['payme_amount', 'Payme'],
            ];

            foreach ($initialPayments as $method => [$field, $label]) {
                $amount = (float) ($validated[$field] ?? 0);

                if ($amount > 0) {
                    $serviceLog->addPayment(
                        amount: $amount,
                        method: $method,
                        notes: "Boshlang'ich to'lov ({$label})"
                    );
                }
            }

            // Avtomatik eslatmalarni probeg asosida (qayta) hisoblash
            $reminderService->recalculateForVehicle($serviceLog->vehicle_id);

            if ($wasOnboarding) {
                $workshop->advanceOnboarding('result');
            }

            DB::commit();

            // Mijozga avtomatik elektron kvitansiya (agar Telegram ulangan bo'lsa)
            if ($vehicle->client->telegram_id) {
                $telegramBot->sendReceipt($vehicle->client->telegram_id, [
                    'client_name' => $vehicle->client->name,
                    'vehicle_make' => $vehicle->make,
                    'vehicle_model' => $vehicle->model,
                    'service_type' => $serviceLog->service_type,
                    'odometer_reading' => number_format($serviceLog->odometer_reading),
                    'total_amount' => number_format($serviceLog->total_amount, 0) . " so'm",
                    'remaining_amount' => (float) $serviceLog->remaining_amount,
                    'cashback_earned' => $cashbackService->earnedForServiceLog($serviceLog),
                    'cashback_balance' => (float) $vehicle->client->fresh()->cashback_balance,
                    'next_service_km' => $serviceLog->next_service_km > 0 ? number_format($serviceLog->odometer_reading + $serviceLog->next_service_km) : null,
                    'locale' => $vehicle->client->locale ?? 'uz',
                ]);
            }

            if ($wasOnboarding) {
                return redirect()->route('onboarding.result');
            }

            return redirect()->route('vehicles.show', $vehicle->id)
                ->with('success', 'Servis yozuvi muvaffaqiyatli qo\'shildi!');
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['error' => 'Xatolik yuz berdi: ' . $e->getMessage()])->withInput();
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, ServiceLog $serviceLog): Response
    {
        $user = $request->user();

        // Check workshop access
        if ($serviceLog->vehicle->client->workshop_id !== $user->currentWorkshop()->id) {
            abort(403);
        }

        // Check branch access for managers/employees
        if (!$user->canAccessAllBranches() && $serviceLog->branch_id !== $user->branch_id) {
            abort(403);
        }

        $serviceLog->load(['vehicle.client', 'reminders', 'products', 'payments' => fn ($q) => $q->latest('payment_date')]);

        return Inertia::render('ServiceLogs/Show', [
            'serviceLog' => $serviceLog,
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Request $request, ServiceLog $serviceLog): Response
    {
        $user = $request->user();

        // Check workshop access
        if ($serviceLog->vehicle->client->workshop_id !== $user->currentWorkshop()->id) {
            abort(403);
        }

        // Check branch access for managers/employees
        if (!$user->canAccessAllBranches() && $serviceLog->branch_id !== $user->branch_id) {
            abort(403);
        }

        $workshop = $user->currentWorkshop();

        $vehiclesQuery = Vehicle::whereHas('client', function ($query) use ($workshop, $user) {
            $query->where('workshop_id', $workshop->id);

            // Branch filtering
            if (!$user->canAccessAllBranches()) {
                $query->where('branch_id', $user->branch_id);
            }
        });

        $vehicles = $vehiclesQuery
            ->with('client')
            ->get()
            ->map(function ($vehicle) {
                return [
                    'id' => $vehicle->id,
                    'label' => $vehicle->client->name . ' - ' . $vehicle->make . ' ' . $vehicle->model,
                ];
            });

        return Inertia::render('ServiceLogs/Edit', [
            'serviceLog' => $serviceLog,
            'vehicles' => $vehicles,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, ServiceLog $serviceLog, ReminderService $reminderService): RedirectResponse
    {
        $user = $request->user();

        // Check workshop access
        if ($serviceLog->vehicle->client->workshop_id !== $user->currentWorkshop()->id) {
            abort(403);
        }

        // Check branch access for managers/employees
        if (!$user->canAccessAllBranches() && $serviceLog->branch_id !== $user->branch_id) {
            abort(403);
        }

        $validated = $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'service_date' => 'required|date',
            'odometer_reading' => 'required|integer|min:0',
            // 0 — "faqat savdo" (dolivka va h.k.): probeg va eslatmalarga ta'sir qilmaydi
            'next_service_km' => ['required', 'integer', 'max:50000', fn ($a, $v, $fail) => ($v == 0 || $v >= 1000) || $fail("Keyingi servisgacha 0 yoki 1 000 – 50 000 km bo'lsin.")],
            'avg_monthly_km' => 'nullable|integer|min:0',
            'service_type' => 'required|string|max:255',
            'cost' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        // Tekshirish: Vehicle shu ustaxonaga tegishli ekanligini
        $vehicle = Vehicle::with('client')->findOrFail($validated['vehicle_id']);
        if ($vehicle->client->workshop_id !== $user->currentWorkshop()->id) {
            abort(403);
        }

        // Check branch access for the new vehicle
        if (!$user->canAccessAllBranches() && $vehicle->client->branch_id !== $user->branch_id) {
            abort(403);
        }

        $serviceLog->update($validated);

        // Probeg o'zgargan bo'lishi mumkin — eslatmalarni qayta hisoblaymiz
        $reminderService->recalculateForVehicle($serviceLog->vehicle_id);

        return redirect()->route('service-logs.show', $serviceLog)
            ->with('success', 'Servis yozuvi yangilandi!');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, ServiceLog $serviceLog): RedirectResponse
    {
        $user = $request->user();

        // Check workshop access
        if ($serviceLog->vehicle->client->workshop_id !== $user->currentWorkshop()->id) {
            abort(403);
        }

        // Check branch access for managers/employees
        if (!$user->canAccessAllBranches() && $serviceLog->branch_id !== $user->branch_id) {
            abort(403);
        }

        $vehicleId = $serviceLog->vehicle_id;
        DB::transaction(function () use ($serviceLog) {
            app(CashbackService::class)->revertForServiceLog($serviceLog);
            $serviceLog->delete();
        });

        return redirect()->route('vehicles.show', $vehicleId)
            ->with('success', 'Servis yozuvi o\'chirildi!');
    }
}
