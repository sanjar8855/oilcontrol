<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BrandController extends Controller
{
    /**
     * Global brendlar ro'yxati (bo'shlari ham — tahrirlash/o'chirish uchun).
     */
    public function index(): Response
    {
        return Inertia::render('Brands/Index', [
            'brands' => Brand::withCount(['globalProducts as products_count'])
                ->orderByDesc('products_count')
                ->orderBy('name')
                ->get(['id', 'name', 'is_active']),
        ]);
    }

    /**
     * Mahsulot formasidan "tez qo'shish" orqali yangi brend yaratadi.
     * Nom normallashtirilib (trim + case-insensitive) mavjud brend
     * qidiriladi — topilsa o'shani, topilmasa yangisini qaytaradi.
     */
    public function store(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $name = trim($validated['name']);

        $brand = Brand::whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($name)])->first();

        $existed = (bool) $brand;
        if (!$brand) {
            $brand = Brand::create(['name' => $name, 'is_active' => true]);
        }

        // Saytdagi "Global brendlar" sahifasi (Inertia) — sahifaga qaytamiz.
        if ($request->header('X-Inertia')) {
            return back()->with($existed ? 'error' : 'success', $existed ? "«{$brand->name}» brendi allaqachon bor" : 'Brend qo\'shildi!');
        }

        return response()->json(['id' => $brand->id, 'name' => $brand->name]);
    }

    /**
     * Brend nomini o'zgartirish (global katalog sahifasidan).
     */
    public function update(Request $request, Brand $brand): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:brands,name,' . $brand->id,
        ]);

        $brand->update(['name' => trim($validated['name'])]);

        return back()->with('success', 'Brend yangilandi!');
    }

    /**
     * Brendni o'chirish. Mahsuloti bor bo'lsa o'chirilmaydi (avval o'tkazish kerak).
     */
    public function destroy(Brand $brand): RedirectResponse
    {
        $count = $brand->globalProducts()->count();
        if ($count > 0) {
            return back()->with('error', "Brendda {$count} ta mahsulot bor. Avval ularni boshqa brendga o'tkazing.");
        }

        $brand->delete();

        return redirect()->route('brands.index')
            ->with('success', 'Brend o\'chirildi!');
    }
}
