import { router } from '@inertiajs/react';
import { ListPlus, Library, Pencil, Plus, Trash2, X } from 'lucide-react';
import CatalogBrowse from '@/Components/CatalogBrowse';
import SearchInput from '@/Components/SearchInput';
import { Badge, Button, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, Select, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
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
    [key: string]: unknown;
}

export default function GlobalProductsIndex({ products, categories, brands, filters }: Props) {
    const browsing = !filters.search && !filters.category_id && !filters.brand_id;
    const apply = (patch: Props['filters']) =>
        router.get(route('global-products.index'), Object.fromEntries(Object.entries({ ...filters, ...patch }).filter(([, v]) => v)), { preserveState: true, preserveScroll: true, replace: true });

    return (
        <AppLayout title="Global mahsulotlar">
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

            <Card className="flex flex-wrap items-center gap-3 p-4">
                <SearchInput value={filters.search} placeholder="Nomi, artikul, OEM…" />
                <Select value={filters.category_id ?? ''} onChange={(e) => apply({ category_id: e.target.value })} className="h-9 w-auto min-w-44">
                    <option value="">Barcha kategoriyalar</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name} ({c.products_count})
                        </option>
                    ))}
                </Select>
                <Select value={filters.brand_id ?? ''} onChange={(e) => apply({ brand_id: e.target.value })} className="h-9 w-auto min-w-40">
                    <option value="">Barcha brendlar</option>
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

            {browsing ? (
                <CatalogBrowse brands={brands} categories={categories} onSelectBrand={(id) => apply({ brand_id: String(id) })} onSelectCategory={(id) => apply({ category_id: String(id) })} />
            ) : (
                <Card className="overflow-hidden">
                    {products.data.length === 0 ? (
                        <EmptyState icon={<Library className="size-6" />} title="Mahsulot topilmadi" />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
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
                                            <div className="font-semibold">{product.name}</div>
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
                                                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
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
