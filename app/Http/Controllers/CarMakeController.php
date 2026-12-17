<?php

namespace App\Http\Controllers;

use App\Models\CarMake;
use App\Models\CarModel;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CarMakeController extends Controller
{
    /**
     * Display a listing of car makes with their models.
     */
    public function index(Request $request): Response
    {
        $workshop = $request->user()->currentWorkshop();

        // Mini app: `summary=1` — markalar ro'yxati (qidiruv uchun model nomlari bilan), mahsulotlarsiz.
        if ($request->boolean('summary')) {
            return Inertia::render('CarMakes/Index', [
                'carMakes' => CarMake::withCount('carModels')
                    ->with(['carModels' => fn ($q) => $q->select('id', 'car_make_id', 'name')->orderBy('name')])
                    ->orderBy('sort_order')
                    ->orderBy('name')
                    ->get(),
                'products' => [],
                'hasWorkshop' => (bool) $workshop,
            ]);
        }

        $carMakes = CarMake::with(['carModels' => function ($query) use ($workshop) {
            $query->orderBy('name')->with(['products' => function ($query) use ($workshop) {
                // Faqat sahifa ishlatadigan ustunlar — aks holda minglab bog'lanishda payload MB'larga yetadi.
                $query->select('products.id', 'products.name', 'products.unit', 'products.category_id')
                    ->orderBy('products.name')
                    ->when($workshop, fn ($q) => $q->where('products.workshop_id', $workshop->id));
            }]);
        }])
            // Mini app: `make_id` — bitta marka va uning modellari.
            ->when($request->filled('make_id'), fn ($q) => $q->whereKey($request->integer('make_id')))
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        // Global katalog (superadmin): bitta marka ochilganda — modellarga bog'langan global mahsulotlar ham.
        if ($request->filled('make_id') && $request->user()->can('global-products.manage')) {
            $carMakes->load(['carModels.globalProducts' => fn ($q) => $q->select('global_products.id', 'global_products.name', 'global_products.unit')->orderBy('global_products.name')]);
            $carMakes->each(fn (CarMake $make) => $make->carModels->each(
                fn (CarModel $model) => $model->globalProducts->each(
                    fn ($product) => $product->pivot->setHidden(['car_model_id', 'global_product_id', 'created_at', 'updated_at'])
                )
            ));
        }

        $carMakes->each(fn (CarMake $make) => $make->carModels->each(
            fn (CarModel $model) => $model->products->each(
                fn (Product $product) => $product->pivot->setHidden(['car_model_id', 'product_id', 'created_at', 'updated_at'])
            )
        ));

        $products = $workshop
            ? $workshop->products()->orderBy('name')->get(['id', 'name', 'unit', 'selling_price', 'category_id'])
            : [];

        // Bog'langan mahsulotlarni kategoriya bo'yicha guruhlash uchun: id => nom
        $categories = $workshop
            ? $workshop->categories()->pluck('name', 'id')
            : [];

        return Inertia::render('CarMakes/Index', [
            'carMakes' => $carMakes,
            'products' => $products,
            'categories' => $categories,
            'hasWorkshop' => (bool) $workshop,
        ]);
    }

    /**
     * Store a newly created car make.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:car_makes,name',
            'sort_order' => 'nullable|integer|min:0|max:9999',
        ]);

        CarMake::create($validated);

        return redirect()->route('car-makes.index')
            ->with('success', 'Avtomobil markasi qo\'shildi!');
    }

    /**
     * Update the specified car make.
     */
    public function update(Request $request, CarMake $carMake): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:car_makes,name,' . $carMake->id,
            'sort_order' => 'nullable|integer|min:0|max:9999',
        ]);

        $carMake->update($validated);

        return redirect()->route('car-makes.index')
            ->with('success', 'Avtomobil markasi yangilandi!');
    }

    /**
     * Remove the specified car make (and its models).
     */
    public function destroy(Request $request, CarMake $carMake): RedirectResponse
    {
        $carMake->delete();

        return redirect()->route('car-makes.index')
            ->with('success', 'Avtomobil markasi o\'chirildi!');
    }

    /**
     * Store a newly created car model under a make.
     */
    public function storeModel(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'car_make_id' => 'required|exists:car_makes,id',
            'name' => 'required|string|max:255',
            'oil_capacity_liters' => 'nullable|numeric|min:0|max:99.99',
            'antifreeze_capacity_min_liters' => 'nullable|numeric|min:0|max:99.99',
            'antifreeze_capacity_max_liters' => 'nullable|numeric|min:0|max:99.99',
        ]);

        $exists = CarModel::where('car_make_id', $validated['car_make_id'])
            ->where('name', $validated['name'])
            ->exists();

        if ($exists) {
            return redirect()->route('car-makes.index')
                ->with('error', 'Bu marka uchun bunday nom allaqachon mavjud!');
        }

        CarModel::create($validated);

        return redirect()->route('car-makes.index')
            ->with('success', 'Avtomobil turi qo\'shildi!');
    }

    /**
     * Update the specified car model.
     */
    public function updateModel(Request $request, CarModel $carModel): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'oil_capacity_liters' => 'nullable|numeric|min:0|max:99.99',
            'antifreeze_capacity_min_liters' => 'nullable|numeric|min:0|max:99.99',
            'antifreeze_capacity_max_liters' => 'nullable|numeric|min:0|max:99.99',
        ]);

        $exists = CarModel::where('car_make_id', $carModel->car_make_id)
            ->where('name', $validated['name'])
            ->where('id', '!=', $carModel->id)
            ->exists();

        if ($exists) {
            return redirect()->route('car-makes.index')
                ->with('error', 'Bu marka uchun bunday nom allaqachon mavjud!');
        }

        $carModel->update($validated);

        return redirect()->route('car-makes.index')
            ->with('success', 'Avtomobil turi yangilandi!');
    }

    /**
     * Remove the specified car model.
     */
    public function destroyModel(Request $request, CarModel $carModel): RedirectResponse
    {
        $carModel->delete();

        return redirect()->route('car-makes.index')
            ->with('success', 'Avtomobil turi o\'chirildi!');
    }

    /**
     * Link a workshop product to a car model with a default quantity.
     */
    public function attachProduct(Request $request, CarModel $carModel): RedirectResponse
    {
        $workshop = $request->user()->currentWorkshop();

        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|numeric|min:0.01|max:9999.99',
        ]);

        $product = Product::findOrFail($validated['product_id']);
        if (!$workshop || $product->workshop_id !== $workshop->id) {
            abort(403);
        }

        $carModel->products()->syncWithoutDetaching([
            $product->id => ['quantity' => $validated['quantity']],
        ]);

        return back()->with('success', 'Mahsulot avtomobil turiga bog\'landi!');
    }

    /**
     * Update the linked quantity for a product already attached to a car model.
     */
    public function updateProductQuantity(Request $request, CarModel $carModel, Product $product): RedirectResponse
    {
        $workshop = $request->user()->currentWorkshop();
        if (!$workshop || $product->workshop_id !== $workshop->id) {
            abort(403);
        }

        $validated = $request->validate([
            'quantity' => 'required|numeric|min:0.01|max:9999.99',
        ]);

        $carModel->products()->updateExistingPivot($product->id, ['quantity' => $validated['quantity']]);

        return back()->with('success', 'Miqdor yangilandi!');
    }

    /**
     * Unlink a workshop product from a car model.
     */
    public function detachProduct(Request $request, CarModel $carModel, Product $product): RedirectResponse
    {
        $workshop = $request->user()->currentWorkshop();
        if (!$workshop || $product->workshop_id !== $workshop->id) {
            abort(403);
        }

        $carModel->products()->detach($product->id);

        return back()->with('success', 'Mahsulot bog\'lanishi o\'chirildi!');
    }
}
