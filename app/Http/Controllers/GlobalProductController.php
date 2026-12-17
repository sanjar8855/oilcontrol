<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\CarMake;
use App\Models\CarModel;
use App\Models\GlobalCategory;
use App\Models\GlobalProduct;
use App\Services\GlobalProductMatcher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class GlobalProductController extends Controller
{
    /**
     * Kategoriya nomi matn sifatida kiritiladi — mavjud bo'lsa o'shanga
     * bog'lanadi, bo'lmasa avtomatik yaratiladi.
     */
    private function resolveCategoryId(?string $categoryName): ?int
    {
        $categoryName = trim((string) $categoryName);

        if ($categoryName === '') {
            return null;
        }

        return GlobalCategory::firstOrCreate(['name' => $categoryName])->id;
    }

    public function index(Request $request): Response
    {
        $query = GlobalProduct::with(['globalCategory', 'brand']);

        // "none" — kategoriyasiz / brendsiz mahsulotlar
        GlobalProductMatcher::applyFilter($query, 'global_category_id', $request->input('category_id'));
        GlobalProductMatcher::applyFilter($query, 'brand_id', $request->input('brand_id'));

        // Kategoriya ochilganda XATO brendidagi mahsulotlar ko'rinmaydi (XATO brendini
        // ochganda esa — ko'rinadi). Kerak bo'lsa haqiqiy brendga o'tkaziladi.
        if ($request->filled('category_id') && ! $request->filled('brand_id')) {
            $query->withoutXato();
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        // Bitta brend/kategoriya ochilganda — hammasi bitta sahifada (pagination'siz).
        $focused = is_numeric($request->input('brand_id')) || is_numeric($request->input('category_id'));
        $perPage = $focused ? max(1, (clone $query)->count()) : 30;
        $products = $query->orderBy('name')->paginate($perPage)->withQueryString();
        // Faqat mahsuloti bor kategoriyalar (+ hozir tanlangani, bo'sh bo'lsa ham).
        $notXato = fn ($q) => $q->withoutXato();
        $categories = GlobalCategory::withCount(['globalProducts as products_count' => $notXato])
            ->where(function ($q) use ($request, $notXato) {
                $q->whereHas('globalProducts', $notXato);
                if (is_numeric($request->input('category_id'))) {
                    $q->orWhere('id', $request->category_id);
                }
            })
            ->orderBy('name')
            ->get();
        // Brendlar ham xuddi shunday: faqat mahsuloti borlari (+ hozir tanlangani).
        $brands = Brand::withCount(['globalProducts as products_count'])
            ->where(function ($q) use ($request) {
                $q->has('globalProducts');
                if (is_numeric($request->input('brand_id'))) {
                    $q->orWhere('id', $request->brand_id);
                }
            })
            ->orderBy('name')
            ->get();

        return Inertia::render('GlobalProducts/Index', [
            'products' => $products,
            'categories' => $categories,
            'brands' => $brands,
            'filters' => $request->only(['category_id', 'brand_id', 'search']),
            'uncategorizedCount' => GlobalProduct::whereNull('global_category_id')->withoutXato()->count(),
            'unbrandedCount' => GlobalProduct::whereNull('brand_id')->count(),
            // Ommaviy o'tkazish uchun — bo'sh kategoriya/brendlar ham
            'categoryOptions' => GlobalCategory::orderBy('name')->get(['id', 'name']),
            'brandOptions' => Brand::orderBy('name')->get(['id', 'name']),
            // Bitta kategoriya/brend ochilganda — uning "batafsil" sarlavhasi (tahrirlash/o'chirish)
            'currentCategory' => is_numeric($request->input('category_id')) ? GlobalCategory::find($request->category_id, ['id', 'name', 'is_active']) : null,
            'currentBrand' => is_numeric($request->input('brand_id')) ? Brand::find($request->brand_id, ['id', 'name', 'is_active']) : null,
        ]);
    }

    /**
     * Tanlangan global mahsulotlarni bitta kategoriyaga yoki brendga
     * ommaviy o'tkazadi (value_id = null — bog'lanishni olib tashlaydi).
     */
    public function bulkAssign(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:global_products,id',
            'field' => 'required|in:category,brand',
            'value_id' => [
                'nullable',
                'integer',
                $request->input('field') === 'brand' ? 'exists:brands,id' : 'exists:global_categories,id',
            ],
        ]);

        $column = $validated['field'] === 'brand' ? 'brand_id' : 'global_category_id';
        $count = GlobalProduct::whereIn('id', $validated['ids'])->update([$column => $validated['value_id'] ?? null]);

        $what = $validated['field'] === 'brand' ? 'brend' : 'kategoriya';

        return redirect()->back(fallback: route('global-products.index'))
            ->with('success', "{$count} ta mahsulotning {$what}i yangilandi!");
    }

    public function create(Request $request): Response
    {
        // Brend / kategoriya batafsil sahifasidan kelinsa — forma shu bilan oldindan to'ldiriladi.
        $brand = is_numeric($request->input('brand_id')) ? Brand::find($request->brand_id) : null;
        $category = is_numeric($request->input('category_id')) ? GlobalCategory::find($request->category_id) : null;

        return Inertia::render('GlobalProducts/Create', [
            'categoryNames' => GlobalCategory::orderBy('name')->pluck('name'),
            'brands' => Brand::orderBy('name')->get(['id', 'name']),
            'viscosityOptions' => $this->viscosityOptions(),
            'defaults' => [
                'brand_id' => $brand?->id,
                'category_id' => $category?->id,
                'category_name' => $category?->name,
                'return_to' => $brand ? 'brand' : ($category ? 'category' : null),
            ],
        ]);
    }

    private function validationRules(): array
    {
        return [
            'category_name' => 'nullable|string|max:255',
            'brand_id' => 'nullable|exists:brands,id',
            'name' => 'required|string|max:255',
            'sku' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'unit' => 'required|string|max:50',
            'barcode' => 'nullable|string|max:255',
            'viscosity' => 'nullable|string|max:20',
            'is_active' => 'boolean',
        ];
    }

    /** "10w-40 " → "10W-40" — importdagi qiymatlar bilan bir xil ko'rinishda saqlanadi. */
    private function normalizeViscosity(array $validated): array
    {
        if (array_key_exists('viscosity', $validated)) {
            $value = strtoupper(preg_replace('/\s+/', '', (string) $validated['viscosity']));
            $validated['viscosity'] = $value !== '' ? $value : null;
        }

        return $validated;
    }

    private function viscosityOptions()
    {
        return GlobalProduct::whereNotNull('viscosity')->distinct()->orderBy('viscosity')->pluck('viscosity');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->normalizeViscosity($request->validate($this->validationRules()));

        $validated['global_category_id'] = $this->resolveCategoryId($validated['category_name'] ?? null);
        unset($validated['category_name']);

        $returnTo = $request->input('return_to');
        $product = GlobalProduct::create($validated);

        // Brend / kategoriya sahifasidan qo'shilgan bo'lsa — o'sha sahifaga qaytamiz.
        $params = match (true) {
            $returnTo === 'brand' && $product->brand_id => ['brand_id' => $product->brand_id],
            $returnTo === 'category' && $product->global_category_id => ['category_id' => $product->global_category_id],
            default => [],
        };

        return redirect()->route('global-products.index', $params)
            ->with('success', 'Mahsulot katalogga qo\'shildi!');
    }

    public function edit(GlobalProduct $globalProduct): Response
    {
        return Inertia::render('GlobalProducts/Edit', [
            'product' => $globalProduct->load(['globalCategory', 'brand', 'carModels']),
            'categoryNames' => GlobalCategory::orderBy('name')->pluck('name'),
            'brands' => Brand::orderBy('name')->get(['id', 'name']),
            'viscosityOptions' => $this->viscosityOptions(),
            'carMakes' => CarMake::with(['carModels' => fn ($query) => $query->orderBy('name')])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function update(Request $request, GlobalProduct $globalProduct): RedirectResponse
    {
        $validated = $this->normalizeViscosity($request->validate($this->validationRules()));

        $validated['global_category_id'] = $this->resolveCategoryId($validated['category_name'] ?? null);
        unset($validated['category_name']);

        $old = $globalProduct->only(['name', 'unit', 'sku', 'barcode', 'global_category_id']);
        $globalProduct->update($validated);
        // Kompaniyalardagi nusxalar ham yangilanadi (kompaniya o'zi o'zgartirmagan maydonlar)
        app(\App\Services\GlobalProductSync::class)->pushChanges($globalProduct, $old);

        return redirect()->route('global-products.index')
            ->with('success', 'Mahsulot ma\'lumotlari yangilandi!');
    }

    public function destroy(GlobalProduct $globalProduct): RedirectResponse
    {
        $globalProduct->delete();

        // Filtrlar (brand_id, category_id, search, page) saqlanib qolishi uchun shu sahifaga qaytamiz.
        return redirect()->back(fallback: route('global-products.index'))
            ->with('success', 'Mahsulot katalogdan o\'chirildi!');
    }

    public function bulkCreate(): Response
    {
        return Inertia::render('GlobalProducts/BulkCreate', [
            'categoryNames' => GlobalCategory::orderBy('name')->pluck('name'),
        ]);
    }

    public function bulkStore(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.category_name' => 'nullable|string|max:255',
            'items.*.name' => 'required|string|max:255',
            'items.*.sku' => 'nullable|string|max:255',
            'items.*.unit' => 'required|string|max:50',
            'items.*.barcode' => 'nullable|string|max:255',
        ]);

        DB::beginTransaction();
        try {
            $created = 0;

            foreach ($validated['items'] as $item) {
                GlobalProduct::create([
                    'global_category_id' => $this->resolveCategoryId($item['category_name'] ?? null),
                    'name' => $item['name'],
                    'sku' => $item['sku'] ?? null,
                    'unit' => $item['unit'],
                    'barcode' => $item['barcode'] ?? null,
                    'is_active' => true,
                ]);
                $created++;
            }

            DB::commit();

            return redirect()->route('global-products.index')
                ->with('success', "{$created} ta mahsulot katalogga qo'shildi!");
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['error' => 'Xatolik yuz berdi: ' . $e->getMessage()])->withInput();
        }
    }

    /**
     * Ushbu global mahsulotni bir avtomobil turiga (kerakli miqdor bilan)
     * bog'laydi — mavjud bo'lsa miqdorni yangilaydi.
     */
    public function attachCarModel(Request $request, GlobalProduct $globalProduct): RedirectResponse
    {
        $validated = $request->validate([
            'car_model_id' => 'required|exists:car_models,id',
            'quantity' => 'required|numeric|min:0.01|max:9999.99',
        ]);

        $globalProduct->carModels()->syncWithoutDetaching([
            $validated['car_model_id'] => ['quantity' => $validated['quantity']],
        ]);

        return back()->with('success', 'Avtomobil turi bog\'landi!');
    }

    /**
     * Bog'langan avtomobil turi uchun kerakli miqdorni yangilaydi.
     */
    public function updateCarModelQuantity(Request $request, GlobalProduct $globalProduct, CarModel $carModel): RedirectResponse
    {
        $validated = $request->validate([
            'quantity' => 'required|numeric|min:0.01|max:9999.99',
        ]);

        $globalProduct->carModels()->updateExistingPivot($carModel->id, ['quantity' => $validated['quantity']]);

        return back()->with('success', 'Miqdor yangilandi!');
    }

    /**
     * Avtomobil turi bilan bog'lanishni uzadi.
     */
    public function detachCarModel(GlobalProduct $globalProduct, CarModel $carModel): RedirectResponse
    {
        $globalProduct->carModels()->detach($carModel->id);

        return back()->with('success', 'Bog\'lanish o\'chirildi!');
    }
}
