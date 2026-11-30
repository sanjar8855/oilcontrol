/** Global katalogni brend yoki kategoriya bo'yicha ko'rib chiqish (qidiruvsiz holat). */
export default function CatalogBrowse({
    brands,
    categories,
    onSelectBrand,
    onSelectCategory,
}: {
    brands: { id: number; name: string; products_count: number }[];
    categories: { id: number; name: string; products_count: number }[];
    onSelectBrand: (id: number) => void;
    onSelectCategory: (id: number) => void;
}) {
    if (brands.length === 0 && categories.length === 0) {
        return <p className="py-12 text-center text-sm text-slate-500">Hali brend yoki kategoriya qo'shilmagan</p>;
    }

    return (
        <div className="space-y-6">
            {brands.length > 0 && (
                <div>
                    <h3 className="mb-2 text-sm font-bold text-slate-700 dark:text-slate-300">Brend bo'yicha</h3>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {brands.map((brand) => (
                            <button
                                key={brand.id}
                                type="button"
                                onClick={() => onSelectBrand(brand.id)}
                                className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:border-amber-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                            >
                                <span className="text-sm font-bold text-slate-900 dark:text-white">{brand.name}</span>
                                <span className="mt-1 text-xs text-slate-500">{brand.products_count} ta mahsulot</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
            {categories.length > 0 && (
                <div>
                    <h3 className="mb-2 text-sm font-bold text-slate-700 dark:text-slate-300">Kategoriya bo'yicha</h3>
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        {categories.map((category) => (
                            <button
                                key={category.id}
                                type="button"
                                onClick={() => onSelectCategory(category.id)}
                                className="flex w-full items-center justify-between border-b border-slate-100 px-4 py-3 text-left last:border-b-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                            >
                                <span className="text-sm font-medium">{category.name}</span>
                                <span className="text-xs text-slate-500">{category.products_count} ta mahsulot</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
