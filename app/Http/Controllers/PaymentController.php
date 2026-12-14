<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\ServiceLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    /**
     * ServiceLog uchun to'lovlarni ko'rsatish
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $workshop = $user->currentWorkshop();

        $query = Payment::where('workshop_id', $workshop->id);

        // Branch filtering
        if (!$user->canAccessAllBranches()) {
            $query->where('branch_id', $user->branch_id);
        }

        // clone: latest() $query'ni o'zgartiradi — aks holda pastdagi GROUP BY so'roviga
        // ORDER BY payment_date o'tib, MySQL (only_full_group_by) xato beradi.
        $payments = (clone $query)->with(['serviceLog.vehicle.client', 'user'])
            ->latest('payment_date')
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        $debtLogs = $this->debtLogsQuery($user)
            ->with('vehicle.client:id,name,phone')
            ->orderBy('due_date')
            ->orderBy('service_date')
            ->take(50)
            ->get();

        $monthStart = now()->startOfMonth();
        $monthPayments = (clone $query)->where('payment_date', '>=', $monthStart);

        return Inertia::render('Payments/Index', [
            'payments' => $payments,
            'debtLogs' => $debtLogs,
            'summary' => [
                'total_debt' => (float) $this->debtLogsQuery($user)->sum('remaining_amount'),
                'debtors' => $this->debtLogsQuery($user)->count(),
                'overdue' => $this->debtLogsQuery($user)->whereNotNull('due_date')->where('due_date', '<', now()->startOfDay())->count(),
                'month_collected' => (float) (clone $monthPayments)->sum('amount'),
                'by_method' => (clone $monthPayments)->selectRaw('payment_method, SUM(amount) as total')->groupBy('payment_method')->pluck('total', 'payment_method'),
            ],
        ]);
    }

    /**
     * Qarzi qolgan servis yozuvlari (joriy ustaxona va xodimning filiali bo'yicha).
     */
    private function debtLogsQuery($user)
    {
        $workshop = $user->currentWorkshop();

        return ServiceLog::query()
            ->whereHas('vehicle.client', fn ($q) => $q->where('workshop_id', $workshop->id))
            ->when(!$user->canAccessAllBranches(), fn ($q) => $q->where('branch_id', $user->branch_id))
            ->where('remaining_amount', '>', 0);
    }

    /**
     * Yangi to'lov qo'shish formasini ko'rsatish
     */
    public function create(Request $request): Response
    {
        $serviceLogId = $request->query('service_log_id');
        $serviceLog = null;

        if ($serviceLogId) {
            $serviceLog = ServiceLog::with(['vehicle.client', 'products'])
                ->findOrFail($serviceLogId);

            // Tekshirish
            if ($serviceLog->vehicle->client->workshop_id !== $request->user()->currentWorkshop()->id) {
                abort(403);
            }
        }

        return Inertia::render('Payments/Create', [
            'serviceLog' => $serviceLog,
            // Servis tanlanmagan bo'lsa — qarzi bor servislardan birini tanlash uchun
            'debtLogs' => $serviceLog ? [] : $this->debtLogsQuery($request->user())
                ->with('vehicle.client:id,name')
                ->latest('service_date')
                ->take(100)
                ->get(),
        ]);
    }

    /**
     * Yangi to'lovni saqlash
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'service_log_id' => 'required|exists:service_logs,id',
            'amount' => 'required|numeric|min:0.01',
            'currency' => 'nullable|in:USD,UZS',
            'payment_date' => 'required|date',
            'payment_method' => 'required|in:cash,card,click,payme,transfer,other',
            'notes' => 'nullable|string',
        ]);

        $user = $request->user();
        $serviceLog = ServiceLog::with('vehicle.client')->findOrFail($validated['service_log_id']);

        // Tekshirish
        if ($serviceLog->vehicle->client->workshop_id !== $user->currentWorkshop()->id) {
            abort(403);
        }

        // Check branch access
        if (!$user->canAccessAllBranches() && $serviceLog->branch_id !== $user->branch_id) {
            abort(403);
        }

        // Qarz miqdorini tekshirish
        if ($validated['amount'] > $serviceLog->remaining_amount) {
            return back()->withErrors([
                'amount' => "To'lov summasi qolgan qarzdan ko'p bo'lishi mumkin emas. Qolgan qarz: {$serviceLog->remaining_amount}"
            ])->withInput();
        }

        // To'lovni qo'shish
        $serviceLog->addPayment(
            amount: $validated['amount'],
            method: $validated['payment_method'],
            notes: $validated['notes'] ?? null
        );

        return redirect()->route('service-logs.show', $serviceLog->id)
            ->with('success', 'To\'lov muvaffaqiyatli qo\'shildi!');
    }

    /**
     * To'lovni ko'rsatish
     */
    public function show(Request $request, Payment $payment): Response
    {
        $user = $request->user();

        // Tekshirish
        if ($payment->workshop_id !== $user->currentWorkshop()->id) {
            abort(403);
        }

        // Check branch access
        if (!$user->canAccessAllBranches() && $payment->branch_id !== $user->branch_id) {
            abort(403);
        }

        $payment->load(['serviceLog.vehicle.client', 'user']);

        return Inertia::render('Payments/Show', [
            'payment' => $payment,
        ]);
    }

    /**
     * To'lovni o'chirish
     */
    public function destroy(Request $request, Payment $payment): RedirectResponse
    {
        $user = $request->user();

        // Tekshirish
        if ($payment->workshop_id !== $user->currentWorkshop()->id) {
            abort(403);
        }

        // Check branch access
        if (!$user->canAccessAllBranches() && $payment->branch_id !== $user->branch_id) {
            abort(403);
        }

        $serviceLogId = $payment->service_log_id;
        $serviceLog = $payment->serviceLog;

        // To'lovni o'chirish va ServiceLog ni yangilash
        $serviceLog->paid_amount -= $payment->amount;
        $serviceLog->remaining_amount += $payment->amount;

        if ($serviceLog->remaining_amount >= $serviceLog->total_amount) {
            $serviceLog->payment_status = 'unpaid';
        } elseif ($serviceLog->remaining_amount > 0) {
            $serviceLog->payment_status = 'partial';
        } else {
            $serviceLog->payment_status = 'paid';
        }

        $serviceLog->save();
        $payment->delete();

        return redirect()->route('service-logs.show', $serviceLogId)
            ->with('success', 'To\'lov o\'chirildi!');
    }
}
