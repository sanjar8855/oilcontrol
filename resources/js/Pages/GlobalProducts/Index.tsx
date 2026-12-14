import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowLeft, FolderInput, FolderTree, ListPlus, Library, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import CatalogBrowse from '@/Components/CatalogBrowse';
import SearchInput from '@/Components/SearchInput';
import { Badge, Button, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, Select, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import GlobalTaxonModal, { deleteTaxon, type Taxon, type TaxonKind } from '@/Components/GlobalTaxonModal';
import { formatMoney } from '@/lib/format';
import type { Num, Paginated } from '@/types';

interface GlobalProduct {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    viscosity: string | null;
    oem_code: string | null;
    recommended_price: Num | null;
    is_active: boolean;
    global_category?: { name: string } | null;
    brand?: { name: string } | null;
}

interface Props {
    products: Paginated<GlobalProduct>;
    categories: { id: number; name: string; products_count: number }[];
    brands: { id: number; name: string; products_count: number }[];
    filters: { category_id?: string; brand_id?: string; search?: string };
    uncategorizedCount: number;
    unbrandedCount: number;
    categoryOptions: { id: number; name: string }[];
    brandOptions: { id: number; name: string }[];
    currentCategory: Taxon | null;
    currentBrand: Taxon | null;
    [key: string]: unknown;
}

export default function GlobalProductsIndex({ products, categories, brands, filters, uncategorizedCount, unbrandedCount, categoryOptions, brandOptions, currentCategory, currentBrand }: Props) {
    const [editing, setEditing] = useState<Taxon | null>(null);
    // Bitta kategoriya yoki bitta brend ochilgan bo'lsa — o'shaning "batafsil" sahifasi.
    const focus: { kind: TaxonKind; item: Taxon } | null =
        currentCategory && !filters.brand_id ? { kind: 'category', item: currentCategory } : currentBrand && !filters.category_id ? { kind: 'brand', item: currentBrand } : null;
    const [selected, setSelected] = useState<number[]>([]);
    const [field, setField] = useState<'category' | 'brand'>('category');
    const [valueId, setValueId] = useState('');
    const [busy, setBusy] = useState(false);
    const pageIds = products.data.map((p) => p.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
    const toggle = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
    const toggleAll = () => setSelected((s) => (allSelected ? s.filter((id) => !pageIds.includes(id)) : [...new Set([...s, ...pageIds])]));
    const assign = () =>
        router.post(
            route('global-products.bulk-assign'),
            { ids: selected, field, value_id: valueId === 'none' ? null : Number(valueId) },
            { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false), onSuccess: () => setSelected([]) },
        );
    const browsing = !filters.search && !filters.category_id && !filters.brand_id;
    const apply = (patch: Props['filters']) =>
        router.get(route('global-products.index'), Object.fromEntries(Object.entries({ ...filters, ...patch }).filter(([, v]) => v)), { preserveState: true, preserveScroll: true, replace: true });

    return (
        <AppLayout title="Global mahsulotlar">
            {focus ? (
                <PageHeader
                    title={
                        <span className="flex items-center gap-2">
                            {focus.kind === 'brand' ? <Tag className="size-5 text-amber-500" /> : <FolderTree className="size-5 text-amber-500" />}
                            {focus.item.name}
                        </span>
                    }
                    description={`${focus.kind === 'brand' ? 'Global brend' : 'Global kategoriya'} · ${products.total} ta mahsulot`}
                    actions={
                        <>
                            <LinkButton href={route(focus.kind === 'brand' ? 'brands.index' : 'global-categories.index')} variant="ghost" icon={<ArrowLeft className="size-4" />}>
                                {focus.kind === 'brand' ? 'Brendlar' : 'Kategoriyalar'}
                            </LinkButton>
                            <LinkButton
                                href={route('global-products.create', focus.kind === 'brand' ? { brand_id: focus.item.id } : { category_id: focus.item.id })}
                                variant="primary"
                                icon={<Plus className="size-4" />}
                            >
                                Mahsulot qo'shish
                            </LinkButton>
                            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(focus.item)}>
                                Tahrirlash
                            </Button>
                            <Button variant="ghost" icon={<Trash2 className="size-4 text-red-500" />} onClick={() => deleteTaxon(focus.kind, focus.item, products.total, confirmDelete)}>
                                O'chirish
                            </Button>
                        </>
                    }
                />
            ) : (
                <PageHeader
                    title="Global katalog"
                    description="Barcha ustaxonalar uchun umumiy mahsulot namunalari (moy, filtr, suyuqliklar)"
                    actions={
                        <>
                            <LinkButton href={route('global-products.bulk-create')} icon={<ListPlus className="size-4" />}>
                                Ko'plab qo'shish
                            </LinkButton>
                            <LinkButton href={route('global-products.create')} variant="primary" icon={<Plus className="size-4" />}>
                                Yangi mahsulot
                            </LinkButton>
                        </>
                    }
                />
            )}
            {focus && <GlobalTaxonModal kind={focus.kind} target={editing} onClose={() => setEditing(null)} />}

            <Card className="flex flex-wrap items-center gap-3 p-4">
                <SearchInput value={filters.search} placeholder="Nomi, artikul, OEM…" />
                <Select value={filters.category_id ?? ''} onChange={(e) => apply({ category_id: e.target.value })} className="h-9 w-auto min-w-44">
                    <option value="">Barcha kategoriyalar</option>
                    {uncategorizedCount > 0 && <option value="none">Kategoriyasiz ({uncategorizedCount})</option>}
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name} ({c.products_count})
                        </option>
                    ))}
                </Select>
                <Select value={filters.brand_id ?? ''} onChange={(e) => apply({ brand_id: e.target.value })} className="h-9 w-auto min-w-40">
                    <option value="">Barcha brendlar</option>
                    {unbrandedCount > 0 && <option value="none">Brendsiz ({unbrandedCount})</option>}
                    {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                            {b.name} ({b.products_count})
                        </option>
                    ))}
                </Select>
                {!browsing && (
                    <Button variant="ghost" size="sm" icon={<X className="size-4" />} onClick={() => router.get(route('global-products.index'))}>
                        Tozalash
                    </Button>
                )}
            </Card>

            {selected.length > 0 && (
                <Card className="sticky top-2 z-10 flex flex-wrap items-center gap-3 border-amber-300 p-3 dark:border-amber-700">
                    <span className="text-sm font-semibold">{selected.length} ta tanlandi</span>
                    <Select value={field} onChange={(e) => (setField(e.target.value as 'category' | 'brand'), setValueId(''))} className="h-9 w-auto">
                        <option value="category">Kategoriyaga o'tkazish</option>
                        <option value="brand">Brendga o'tkazish</option>
                    </Select>
                    <Select value={valueId} onChange={(e) => setValueId(e.target.value)} className="h-9 w-auto min-w-44">
                        <option value="">Tanlang…</option>
                        <option value="none">{field === 'category' ? '✕ Kategoriyani olib tashlash' : '✕ Brendni olib tashlash'}</option>
                        {(field === 'category' ? categoryOptions : brandOptions).map((o) => (
                            <option key={o.id} value={o.id}>
                                {o.name}
                            </option>
                        ))}
                    </Select>
                    <Button size="sm" icon={<FolderInput className="size-4" />} loading={busy} disabled={!valueId} onClick={assign}>
                        Qo'llash
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
                        Bekor qilish
                    </Button>
                </Card>
            )}

            {browsing && uncategorizedCount > 0 && (
                <button type="button" onClick={() => apply({ category_id: 'none' })} className="w-full rounded-xl border border-dashed border-amber-400 bg-amber-50 px-4 py-3 text-left text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                    <b>{uncategorizedCount} ta mahsulot</b> kategoriyasiz — ko'rish va ommaviy kategoriyaga o'tkazish
                </button>
            )}

            {browsing ? (
                <CatalogBrowse brands={brands} categories={categories} onSelectBrand={(id) => apply({ brand_id: String(id) })} onSelectCategory={(id) => apply({ category_id: String(id) })} />
            ) : (
                <Card className="overflow-hidden">
                    {products.data.length === 0 ? (
                        <EmptyState icon={<Library className="size-6" />} title="Mahsulot topilmadi" />
                    ) : (
                        <Table className="[&_td]:py-1.5! [&_th]:py-2!">
                            <thead>
                                <tr>
                                    <Th className="w-10">
                                        <input type="checkbox" checked={allSelected} onChange={toggleAll} className="size-4 rounded accent-amber-500" aria-label="Hammasini tanlash" />
                                    </Th>
                                    <Th>Mahsulot</Th>
                                    <Th>Kategoriya / brend</Th>
                                    <Th>Birlik</Th>
                                    <Th align="right">Tavsiya narx</Th>
                                    <Th align="right" />
                                </tr>
                            </thead>
                            <tbody>
                                {products.data.map((product) => (
                                    <Tr key={product.id} className={!product.is_active ? 'opacity-50' : undefined}>
                                        <Td>
                                            <input type="checkbox" checked={selected.includes(product.id)} onChange={() => toggle(product.id)} className="size-4 rounded accent-amber-500" aria-label="Tanlash" />
                                        </Td>
                                        <Td>
                                            <Link href={route('global-products.edit', product.id)} className="font-semibold hover:text-amber-600 hover:underline">
                                                {product.name}
                                            </Link>
                                            <div className="font-mono text-[11px] text-slate-500">
                                                {product.sku ?? '—'}
                                                {product.oem_code && ` · OEM ${product.oem_code}`}
                                            </div>
                                        </Td>
                                        <Td>
                                            <div className="flex flex-wrap gap-1">
                                                {product.global_category && <Badge>{product.global_category.name}</Badge>}
                                                {product.brand && <Badge tone="violet">{product.brand.name}</Badge>}
                                                {product.viscosity && <Badge tone="amber">{product.viscosity}</Badge>}
                                            </div>
                                        </Td>
                                        <Td className="text-xs">{product.unit}</Td>
                                        <Td align="right" className="font-mono text-xs">
                                            {product.recommended_price ? formatMoney(product.recommended_price) : '—'}
                                        </Td>
                                        <Td align="right">
                                            <div className="flex justify-end gap-1">
                                                <LinkButton href={route('global-products.edit', product.id)} variant="ghost" size="sm" icon={<Pencil className="size-4" />} title="Tahrirlash" />
                                                <button
                                                    type="button"
                                                    onClick={() => confirmDelete(route('global-products.destroy', product.id), `${product.name} ni katalogdan o'chirmoqchimisiz?`)}
                                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                                    title="O'chirish"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </Td>
                                    </Tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                    <Pagination links={products.links} />
                </Card>
            )}
        </AppLayout>
    );
}
