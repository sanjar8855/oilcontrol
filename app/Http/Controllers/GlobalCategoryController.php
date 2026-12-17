<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\GlobalCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GlobalCategoryController extends Controller
{
    /**
     * Display a listing of global categories, alongside brands for the
     * same browse-by-brand-or-category entry point into /global-products.
     */
    public function index(): Response
    {
        // Mahsuloti yo'q kategoriyalar ro'yxatda ko'rinmaydi (lekin o'chirilmaydi —
        // mahsulot qo'shish formasida tanlash mumkin). XATO brendidagi mahsulotlar
        // sanalmaydi: ular faqat XATO brendining o'zida ko'rinadi.
        $notXato = fn ($q) => $q->withoutXato();
        $categories = GlobalCategory::withCount(['globalProducts' => $notXato])
            ->whereHas('globalProducts', $notXato)
            ->orderByDesc('global_products_count')
            ->orderBy('name')
            ->get();

        $brands = Brand::withCount(['globalProducts as products_count'])
            ->has('globalProducts')
            ->orderByDesc('products_count')
            ->orderBy('name')
            ->get();

        return Inertia::render('GlobalCategories/Index', [
            'categories' => $categories,
            'brands' => $brands,
            // Mahsuloti yo'q kategoriya/brendlar (mini app'da nomini tahrirlash uchun)
            'emptyCategories' => GlobalCategory::whereDoesntHave('globalProducts', $notXato)->orderBy('name')->get(['id', 'name', 'is_active']),
            'emptyBrands' => Brand::doesntHave('globalProducts')->orderBy('name')->get(['id', 'name', 'is_active']),
        ]);
    }

    /**
     * Store a newly created global category.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:global_categories,name',
        ]);

        GlobalCategory::create(['name' => $validated['name'], 'is_active' => true]);

        return redirect()->route('global-categories.index')
            ->with('success', 'Kategoriya qo\'shildi!');
    }

    /**
     * Update the specified global category.
     */
    public function update(Request $request, GlobalCategory $globalCategory): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:global_categories,name,' . $globalCategory->id,
            'is_active' => 'boolean',
        ]);

        $globalCategory->update($validated);

        return back()->with('success', 'Kategoriya yangilandi!');
    }

    /**
     * Kategoriyani o'chirish. Mahsuloti bor bo'lsa o'chirilmaydi (avval o'tkazish kerak).
     */
    public function destroy(GlobalCategory $globalCategory): RedirectResponse
    {
        $count = $globalCategory->globalProducts()->count();
        if ($count > 0) {
            return back()->with('error', "Kategoriyada {$count} ta mahsulot bor. Avval ularni boshqa kategoriyaga o'tkazing.");
        }

        $globalCategory->delete();

        return redirect()->route('global-categories.index')
            ->with('success', 'Kategoriya o\'chirildi!');
    }
}
