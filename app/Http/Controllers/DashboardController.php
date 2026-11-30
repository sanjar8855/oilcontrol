<?php

namespace App\Http\Controllers;

use App\Models\CarMake;
use App\Models\Reminder;
use App\Models\ServiceLog;
use App\Models\StockMovement;
use App\Models\Vehicle;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $workshop = $user->currentWorkshop();

        // Agar direktor hali workshopga ega bo'lmasa, yangi yaratamiz (backup)
        if (!$workshop && $user->isDirector()) {
            $workshop = $user->workshop()->create([
                'name' => $user->name . ' Ustaxonasi',
                'owner_name' => $user->name,
                'phone' => '',
                'subscription_plan' => 'trial',
                'trial_ends_at' => now()->addDays(config('plans.trial_days', 30)),
                'is_active' => true,
            ]);
        }

        // Menejer/xodim faqat o'z filiali bo'yicha ko'radi
        $branchId = $user->canAccessAllBranches() ? null : $user->branch_id;
        $monthStart = now()->startOfMonth();

        $serviceLogs = ServiceLog::query()
            ->whereHas('vehicle.client', fn ($q) => $q->where('workshop_id', $workshop->id))
            ->when($branchId, fn ($q) => $q->where('branch_id', $branchId));

        $clients = $workshop->clients()->when($branchId, fn ($q) => $q->where('branch_id', $branchId));
        $products = $workshop->products()->when($branchId, fn ($q) => $q->where('branch_id', $branchId));
        $expenses = $workshop->expenses()->when($branchId, fn ($q) => $q->where('branch_id', $branchId));

        // Daromad = servisning yakuniy summasi (tovar + qo'lda kiritilgan + ish haqi − chegirma)
        $monthlyRevenue = (float) (clone $serviceLogs)->where('service_date', '>=', $monthStart)->sum('total_amount');
        $monthlyServices = (clone $serviceLogs)->where('service_date', '>=', $monthStart)->count();

        // FIFO tannarx: servis orqali chiqqan partiyalarning haqiqiy kirim narxi
        $monthlyCogs = (float) StockMovement::query()
            ->where('workshop_id', $workshop->id)
            ->when($branchId, fn ($q) => $q->where('branch_id', $branchId))
            ->where('movement_type', 'out')
            ->where('reference_type', 'ServiceLog')
            ->where('created_at', '>=', $monthStart)
            ->sum('total_cost');

        $monthlyExpenses = (float) (clone $expenses)->where('expense_date', '>=', $monthStart)->sum('amount');

        $inventoryValue = (float) ((clone $products)
            ->selectRaw('SUM(stock_quantity * COALESCE(purchase_price_uzs, purchase_price, 0)) as total')
            ->value('total') ?? 0);

        $totalDebt = (float) (clone $serviceLogs)->where('remaining_amount', '>', 0)->sum('remaining_amount');
        $debtorsCount = (clone $serviceLogs)->where('remaining_amount', '>', 0)->distinct('vehicle_id')->count('vehicle_id');

        $totalClients = (clone $clients)->count();
        $linkedClients = (clone $clients)->whereNotNull('telegram_id')->count();

        $lowStockProducts = (clone $products)
            ->where('is_active', true)
            ->where('track_inventory', true)
            ->whereColumn('stock_quantity', '<=', 'min_stock_level')
            ->orderBy('stock_quantity')
            ->get(['id', 'name', 'unit', 'stock_quantity', 'min_stock_level']);

        $recentServiceLogs = (clone $serviceLogs)
            ->with('vehicle.client:id,name,phone')
            ->latest('service_date')
            ->latest('id')
            ->take(6)
            ->get();

        $upcomingReminders = Reminder::query()
            ->where('status', 'pending')
            ->whereBetween('scheduled_date', [now()->startOfDay(), now()->addDays(14)->endOfDay()])
            ->whereHas('serviceLog', function ($q) use ($workshop, $branchId) {
                $q->whereHas('vehicle.client', fn ($c) => $c->where('workshop_id', $workshop->id))
                    ->when($branchId, fn ($b) => $b->where('branch_id', $branchId));
            })
            ->with('serviceLog.vehicle.client:id,name,phone,telegram_id')
            ->orderBy('scheduled_date')
            ->take(6)
            ->get();

        return Inertia::render('Dashboard', [
            'workshop' => $workshop->only(['id', 'name', 'subscription_plan']),
            'stats' => [
                'total_clients' => $totalClients,
                'telegram_linked_clients' => $linkedClients,
                'total_vehicles' => Vehicle::whereHas('client', fn ($q) => $q->where('workshop_id', $workshop->id)
                    ->when($branchId, fn ($b) => $b->where('branch_id', $branchId)))->count(),
                'subscription_plan' => $workshop->subscription_plan,
                'days_remaining' => $workshop->daysUntilExpiry(),
                'total_products' => (clone $products)->count(),
                'low_stock_products' => $lowStockProducts->count(),
                'inventory_value' => $inventoryValue,
                'monthly_revenue' => $monthlyRevenue,
                'monthly_services' => $monthlyServices,
                'monthly_cogs' => $monthlyCogs,
                'monthly_expenses' => $monthlyExpenses,
                'profit_loss' => $monthlyRevenue - $monthlyCogs - $monthlyExpenses,
                'total_debt' => $totalDebt,
                'debtors_count' => $debtorsCount,
            ],
            'recentServiceLogs' => $recentServiceLogs,
            'upcomingReminders' => $upcomingReminders,
            'lowStockProducts' => $lowStockProducts->take(5)->values(),
            'carMakeGroups' => CarMake::optionGroups(),
        ]);
    }
}
