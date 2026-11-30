import { router, useForm } from '@inertiajs/react';
import { CheckCircle2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import CatalogBrowse from '@/Components/CatalogBrowse';
import SearchInput from '@/Components/SearchInput';
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Pagination, Select } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney } from '@/lib/format';
import type { Num, Paginated } from '@/types';

interface GlobalProduct {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    viscosity: string | null;
    api_spec: string | null;
    recommended_price: Num | null;
    global_category?: { id: number; name: string } | null;
    brand?: { id: number; name: string } | null;
}

interface Selection {
    purchase_price: string;
    selling_price: string;
    stock_quantity: string;
    min_stock_level: string;
}

interface Props {
    products: Paginated<GlobalProduct>;
    categories: { id: number; name: string; products_count: number }[];
    brands: { id: number; name: string; products_count: number }[];
    copiedGlobalProductIds: number[];
    filters: { category_id?: string; brand_id?: string; search?: string };
    [key: string]: unknown;
}

const cell = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2 font-mono text-xs focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950';

export default function ProductsCatalog({ products, categories, brands, copiedGlobalProductIds, filters }: Props) {
    const [selections, setSelections] = useState<Record<number, Selection>>({});
    const form = useForm({});
    const browsing = !filters.search && !filters.category_id && !filters.brand_id;
    const selectedCount = Object.keys(selections).length;

    const apply = (patch: Props['filters']) => {
        const query = Object.fromEntries(Object.entries({ ...filters, ...patch }).filter(([, v]) => v));
        router.get(route('products.catalog'), query, { preserveState: true, preserveScroll: true, replace: true });
    };

    const toggle = (product: GlobalProduct) =>
        setSelections((current) => {
            const next = { ...current };
            if (next[product.id]) delete next[product.id];
            else next[product.id] = { purchase_price: '', selling_price: product.recommended_price ? String(product.recommended_price) : '', stock_quantity: '', min_stock_level: '' };
            return next;
        });

    const update = (id: number, patch: Partial<Selection>) => setSelections((current) => ({ ...current, [id]: { ...current[id], ...patch } }));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform(() => ({
            items: Object.entries(selections).map(([id, s]) => ({
                global_product_id: Number(id),
                purchase_price: s.purchase_price || 0,
                selling_price: s.selling_price || 0,
                stock_quantity: s.stock_quantity || 0,
                min_stock_level: s.min_stock_level || 0,
            })),
        }));
        form.post(route('products.copy-from-catalog'), { preserveScroll: true, onSuccess: () => setSelections({}) });
    };

    const errors = form.errors as Record<string, string>;

    return (
        <AppLayout title="Global katalog">
            <PageHeader
                title="Global katalogdan qo'shish"
                description="Tayyor mahsulotlarni tanlang, narx va boshlang'ich qoldiqni kiriting — ular sizning omboringizga nusxalanadi"
                back={route('products.index')}
            />
            {errors.error && <Alert tone="red">{errors.error}</Alert>}

            <Card className="flex flex-wrap items-center gap-3 p-4">
                <SearchInput value={filters.search} placeholder="Nomi, artikul, OEM kod…" />
                <Select value={filters.category_id ?? ''} onChange={(e) => apply({ category_id: e.target.value })} className="h-9 w-auto min-w-44">
                    <option value="">Barcha kategoriyalar</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </Select>
                <Select value={filters.brand_id ?? ''} onChange={(e) => apply({ brand_id: e.target.value })} className="h-9 w-auto min-w-40">
                    <option value="">Barcha brendlar</option>
                    {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                            {b.name}
                        </option>
                    ))}
                </Select>
                {!browsing && (
                    <Button variant="ghost" size="sm" icon={<X className="size-4" />} onClick={() => router.get(route('products.catalog'))}>
                        Tozalash
                    </Button>
                )}
            </Card>

            {browsing ? (
                <CatalogBrowse brands={brands} categories={categories} onSelectBrand={(id) => apply({ brand_id: String(id) })} onSelectCategory={(id) => apply({ category_id: String(id) })} />
            ) : (
                <form onSubmit={submit} className="space-y-4">
                    <Card className="overflow-hidden">
                        {products.data.length === 0 ? (
                            <EmptyState title="Katalogda mos mahsulot topilmadi" />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px] text-sm">
                                    <thead className="bg-slate-50 text-left text-[11px] text-slate-500 uppercase dark:bg-slate-950">
                                        <tr>
                                            <th className="w-10 px-3 py-2" />
                                            <th className="px-3 py-2">Mahsulot</th>
                                            <th className="px-3 py-2">Kirim narxi</th>
                                            <th className="px-3 py-2">Sotuv narxi</th>
                                            <th className="px-3 py-2">Qoldiq</th>
                                            <th className="px-3 py-2">Min.</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {products.data.map((product) => {
                                            const copied = copiedGlobalProductIds.includes(product.id);
                                            const selection = selections[product.id];
                                            return (
                                                <tr key={product.id} className={`border-t border-slate-100 dark:border-slate-800 ${copied ? 'opacity-60' : ''} ${selection ? 'bg-amber-50/60 dark:bg-amber-500/5' : ''}`}>
                                                    <td className="px-3 py-2">
                                                        {copied ? (
                                                            <CheckCircle2 className="size-4 text-emerald-600" aria-label="Omborda bor" />
                                                        ) : (
                                                            <input type="checkbox" className="size-4 accent-amber-500" checked={!!selection} onChange={() => toggle(product)} />
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        <div className="font-semibold text-slate-900 dark:text-white">{product.name}</div>
                                                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                                            {product.brand && <Badge tone="violet">{product.brand.name}</Badge>}
                                                            {product.global_category && <Badge>{product.global_category.name}</Badge>}
                                                            {product.viscosity && <Badge tone="amber">{product.viscosity}</Badge>}
                                                            <span className="font-mono">
                                                                {product.sku ?? '—'} / {product.unit}
                                                            </span>
                                                            {product.recommended_price && <span>· tavsiya: {formatMoney(product.recommended_price)}</span>}
                                                            {copied && <Badge tone="emerald">Omborda bor</Badge>}
                                                        </div>
                                                    </td>
                                                    {(['purchase_price', 'selling_price', 'stock_quantity', 'min_stock_level'] as const).map((field) => (
                                                        <td key={field} className="w-32 px-3 py-2">
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                step="0.01"
                                                                disabled={!selection}
                                                                className={`${cell} disabled:opacity-40`}
                                                                value={selection?.[field] ?? ''}
                                                                onChange={(e) => update(product.id, { [field]: e.target.value })}
                                                            />
                                                        </td>
                                                    ))}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <Pagination links={products.links} />
                    </Card>

                    {selectedCount > 0 && (
                        <div className="sticky bottom-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                            <span className="text-sm font-semibold">{selectedCount} ta mahsulot tanlandi</span>
                            <Button type="submit" loading={form.processing}>
                                Omborga qo'shish
                            </Button>
                        </div>
                    )}
                </form>
            )}
        </AppLayout>
    );
}
