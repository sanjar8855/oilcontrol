<?php

namespace App\Http\Controllers;

use App\Models\Salary;
use App\Models\User;
use App\Models\Workshop;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Oylik maoshlar. Barcha so'rovlar joriy ustaxona (tenant) bilan cheklanadi —
 * avval xodimlar va kompaniyalar ro'yxati barcha ustaxonalar bo'yicha chiqib ketardi.
 */
class SalaryController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $workshop = $user->currentWorkshop();
        $month = $request->filled('month') ? $request->string('month')->toString() : now()->format('Y-m');

        $query = Salary::with(['user:id,name,position', 'branch:id,name', 'paidBy:id,name'])
            ->where('workshop_id', $workshop->id)
            ->when(!$user->canAccessAllBranches(), fn ($q) => $q->where('branch_id', $user->branch_id))
            ->when($request->filled('month'), fn ($q) => $q->where('month', $month))
            ->when($request->filled('user_id'), fn ($q) => $q->where('user_id', $request->integer('user_id')))
            ->orderByDesc('payment_date')
            ->orderByDesc('id');

        $salaries = $query->paginate(20)->withQueryString();

        // Oylik vedomost: har bir xodim shu oy uchun maosh olganmi
        $paidThisMonth = Salary::where('workshop_id', $workshop->id)->where('month', $month)->pluck('user_id')->all();
        $payroll = $this->employeesQuery($workshop, $user)
            ->whereNotNull('salary')
            ->whereIn('employment_status', ['active', 'on_leave'])
            ->with('branch:id,name')
            ->orderBy('name')
            ->get(['id', 'name', 'position', 'salary', 'branch_id', 'employment_status'])
            ->map(fn (User $employee) => [
                'id' => $employee->id,
                'name' => $employee->name,
                'position' => $employee->position,
                'salary' => (float) $employee->salary,
                'branch' => $employee->branch?->name,
                'employment_status' => $employee->employment_status,
                'paid' => in_array($employee->id, $paidThisMonth, true),
            ]);

        return Inertia::render('Salaries/Index', [
            'salaries' => $salaries,
            'payroll' => $payroll,
            'month' => $month,
            'summary' => [
                'month_total' => (float) Salary::where('workshop_id', $workshop->id)->where('month', $month)
                    ->selectRaw('COALESCE(SUM(amount + bonus - deduction), 0) as total')->value('total'),
                'planned_total' => (float) $payroll->sum('salary'),
            ],
            'filters' => $request->only(['month', 'user_id']),
        ]);
    }

    public function create(Request $request): Response
    {
        $user = $request->user();
        $workshop = $user->currentWorkshop();

        $employees = $this->employeesQuery($workshop, $user)
            ->whereIn('employment_status', ['active', 'on_leave'])
            ->with('branch:id,name')
            ->orderBy('name')
            ->get(['id', 'name', 'position', 'salary', 'branch_id']);

        return Inertia::render('Salaries/Create', [
            'employees' => $employees,
            'selectedUserId' => $request->query('user_id'),
            'defaultMonth' => $request->query('month', now()->format('Y-m')),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $workshop = $user->currentWorkshop();

        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'amount' => 'required|numeric|min:0',
            'month' => 'required|date_format:Y-m',
            'payment_date' => 'required|date',
            'payment_method' => 'required|in:cash,card,click,payme,transfer,other',
            'bonus' => 'nullable|numeric|min:0',
            'deduction' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        // Xodim shu ustaxonaga (va menejer bo'lsa — uning filialiga) tegishli bo'lishi shart
        $employee = $this->employeesQuery($workshop, $user)->find($validated['user_id']);
        if (!$employee) {
            abort(403);
        }

        $alreadyPaid = Salary::where('workshop_id', $workshop->id)
            ->where('user_id', $employee->id)
            ->where('month', $validated['month'])
            ->exists();

        if ($alreadyPaid) {
            return back()->withErrors([
                'month' => 'Bu xodimga ushbu oy uchun maosh allaqachon to\'langan.',
            ]);
        }

        Salary::create([
            ...$validated,
            'workshop_id' => $workshop->id,
            'branch_id' => $employee->branch_id,
            'bonus' => $validated['bonus'] ?? 0,
            'deduction' => $validated['deduction'] ?? 0,
            'paid_by' => $user->id,
        ]);

        return redirect()->route('salaries.index', ['month' => $validated['month']])
            ->with('success', 'Oylik maosh muvaffaqiyatli to\'landi.');
    }

    public function show(Request $request, Salary $salary): Response
    {
        $this->authorizeAccess($request, $salary);

        $salary->load(['user', 'workshop:id,name', 'branch:id,name', 'paidBy:id,name']);

        return Inertia::render('Salaries/Show', [
            'salary' => $salary,
        ]);
    }

    public function destroy(Request $request, Salary $salary): RedirectResponse
    {
        $this->authorizeAccess($request, $salary);

        // Faqat direktor va superadmin o'chira oladi
        if (!$request->user()->canAccessAllBranches()) {
            return back()->withErrors([
                'error' => 'Sizda maosh yozuvini o\'chirish huquqi yo\'q.',
            ]);
        }

        $salary->delete();

        return redirect()->route('salaries.index')
            ->with('success', 'Maosh yozuvi muvaffaqiyatli o\'chirildi.');
    }

    /**
     * Xodimlar bo'yicha davr hisoboti.
     */
    public function report(Request $request): Response
    {
        $user = $request->user();
        $workshop = $user->currentWorkshop();
        $startDate = $request->input('start_date');
        $endDate = $request->input('end_date');

        $employees = $this->employeesQuery($workshop, $user)
            ->whereNotNull('salary')
            ->whereIn('employment_status', ['active', 'on_leave'])
            ->with(['branch:id,name', 'salaries' => function ($query) use ($workshop, $startDate, $endDate) {
                $query->where('workshop_id', $workshop->id)
                    ->when($startDate, fn ($q) => $q->where('payment_date', '>=', $startDate))
                    ->when($endDate, fn ($q) => $q->where('payment_date', '<=', $endDate))
                    ->orderByDesc('payment_date');
            }])
            ->orderBy('name')
            ->get();

        return Inertia::render('Salaries/Report', [
            'employees' => $employees,
            'filters' => $request->only(['start_date', 'end_date']),
        ]);
    }

    /**
     * Ustaxona xodimlari: direktorning o'zi + ustaxona filiallariga biriktirilganlar.
     * Menejer faqat o'z filiali xodimlarini ko'radi.
     */
    private function employeesQuery(Workshop $workshop, User $user): Builder
    {
        if (!$user->canAccessAllBranches()) {
            return User::query()->where('branch_id', $user->branch_id);
        }

        return User::query()->where(function (Builder $q) use ($workshop) {
            $q->where('id', $workshop->user_id)
                ->orWhereHas('branch', fn ($b) => $b->where('workshop_id', $workshop->id));
        });
    }

    private function authorizeAccess(Request $request, Salary $salary): void
    {
        $user = $request->user();

        if ($salary->workshop_id !== $user->currentWorkshop()?->id) {
            abort(403);
        }

        if (!$user->canAccessAllBranches() && $salary->branch_id !== $user->branch_id) {
            abort(403);
        }
    }
}
