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
        // mahsulot qo'shish formasida tanlash mumkin).
        $categories = GlobalCategory::withCount('globalProducts')
            ->has('globalProducts')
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
            'emptyCategories' => GlobalCategory::doesntHave('globalProducts')->orderBy('name')->get(['id', 'name', 'is_active']),
            'emptyBrands' => Brand::doesntHave('globalProducts')->orderBy('name')->get(['id', 'name']),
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

        return redirect()->route('global-categories.index')
            ->with('success', 'Kategoriya yangilandi!');
    }
}
