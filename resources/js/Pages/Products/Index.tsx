import { Link, router } from '@inertiajs/react';
import { ArrowDownUp, ChevronDown, ChevronUp, Eye, FileSpreadsheet, FileText, Library, ListPlus, Package, PackagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import SearchInput from '@/Components/SearchInput';
import { Badge, Card, confirmDelete, cx, EmptyState, LinkButton, PageHeader, Pagination, Select, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney, formatNumber, formatQty, num } from '@/lib/format';
import type { Category, Paginated, Product } from '@/types';

interface Filters {
    category_id?: string;
    stock_status?: string;
    search?: string;
    sort_by?: string;
    sort_dir?: 'asc' | 'desc';
    per_page?: string;
}

const SORTS = [
    ['name', 'Mahsulot'],
    ['stock_quantity', 'Qoldiq'],
    ['purchase_price', 'Kirim narxi'],
    ['selling_price', 'Sotuv narxi'],
] as const;

export default function ProductsIndex({ products, categories, filters }: { products: Paginated<Product>; categories: Category[]; filters: Filters }) {
    const apply = (patch: Partial<Filters>) => {
        const next = { ...filters, ...patch };
        const query = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== '' && v !== null));
        router.get(route('products.index'), query, { preserveState: true, preserveScroll: true, replace: true });
    };

    const toggleSort = (key: string) => {
        if (filters.sort_by === key) apply({ sort_dir: filters.sort_dir === 'asc' ? 'desc' : 'asc' });
        else apply({ sort_by: key, sort_dir: 'asc' });
    };

    const exportQuery = { category_id: filters.category_id || undefined, stock_status: filters.stock_status || undefined, search: filters.search || undefined };

    return (
        <AppLayout title="Mahsulotlar">
            <PageHeader
                title="Mahsulotlar (ombor)"
                description="Moy, filtr va ehtiyot qismlar — qoldiq FIFO partiyalar bo'yicha hisoblanadi"
                actions={
                    <>
                        <a href={route('products.export.excel', exportQuery)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                            <FileSpreadsheet className="size-4 text-emerald-600" /> Excel
                        </a>
                        <a href={route('products.export.pdf', exportQuery)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                            <FileText className="size-4 text-red-600" /> PDF
                        </a>
                        <LinkButton href={route('products.catalog')} icon={<Library className="size-4" />}>
                            Katalogdan
                        </LinkButton>
                        <LinkButton href={route('products.bulk-create')} icon={<ListPlus className="size-4" />}>
                            Ko'plab qo'shish
                        </LinkButton>
                        <LinkButton href={route('products.create')} variant="primary" icon={<Plus className="size-4" />}>
                            Yangi mahsulot
                        </LinkButton>
                    </>
                }
            />

            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <SearchInput value={filters.search} placeholder="Nomi yoki artikul…" />
                    <Select value={filters.category_id ?? ''} onChange={(e) => apply({ category_id: e.target.value })} className="h-9 w-auto min-w-44">
                        <option value="">Barcha kategoriyalar</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </Select>
                    <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
                        {(
                            [
                                ['', 'Barchasi'],
                                ['in_stock', 'Yetarli'],
                                ['low', 'Kam qolgan'],
                                ['out', 'Tugagan'],
                            ] as const
                        ).map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => apply({ stock_status: value })}
                                className={cx('rounded-md px-2.5 py-1.5 font-semibold', (filters.stock_status ?? '') === value ? 'bg-white shadow-2xs dark:bg-slate-950' : 'text-slate-500')}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                    <span className="ml-auto text-xs text-slate-500">
                        Jami: {products.total} ta
                        {products.from ? ` · ${products.from}–${products.to}` : ''}
                    </span>
                </div>

                {products.data.length === 0 ? (
                    <EmptyState
                        icon={<Package className="size-6" />}
                        title="Mahsulot topilmadi"
                        action={
                            <LinkButton href={route('products.create')} variant="primary" icon={<Plus className="size-4" />}>
                                Mahsulot qo'shish
                            </LinkButton>
                        }
                    />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                {SORTS.map(([key, label]) => (
                                    <Th key={key} align={key === 'name' ? 'left' : 'right'}>
                                        <button type="button" onClick={() => toggleSort(key)} className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-white">
                                            {label}
                                            {filters.sort_by === key ? (
                                                filters.sort_dir === 'asc' ? (
                                                    <ChevronUp className="size-3" />
                                                ) : (
                                                    <ChevronDown className="size-3" />
                                                )
                                            ) : (
                                                <ArrowDownUp className="size-3 opacity-40" />
                                            )}
                                        </button>
                                    </Th>
                                ))}
                                <Th>Ta'minotchi</Th>
                                <Th align="right">Amallar</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.data.map((product) => {
                                const stock = num(product.stock_quantity);
                                const low = product.track_inventory && stock <= num(product.min_stock_level);
                                return (
                                    <Tr key={product.id} className={!product.is_active ? 'opacity-50' : undefined}>
                                        <Td>
                                            <Link href={route('products.show', product.id)} className="font-semibold text-slate-900 hover:text-amber-600 dark:text-white">
                                                {product.name}
                                            </Link>
                                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                                {product.category && <Badge>{product.category.name}</Badge>}
                                                {product.sku && <span className="font-mono">{product.sku}</span>}
                                                {product.currency === 'USD' && <Badge tone="emerald">USD</Badge>}
                                                {product.is_consignment && <Badge tone="violet">Realizatsiya</Badge>}
                                            </div>
                                        </Td>
                                        <Td align="right" className="whitespace-nowrap">
                                            <span className={cx('font-mono font-bold', stock <= 0 ? 'text-red-600' : low ? 'text-amber-600' : 'text-slate-900 dark:text-white')}>
                                                {formatQty(stock, product.unit)}
                                            </span>
                                            {low && <div className="text-[11px] text-amber-600">min {formatNumber(product.min_stock_level, 2)}</div>}
                                        </Td>
                                        <Td align="right" className="font-mono text-xs whitespace-nowrap">
                                            {formatMoney(product.purchase_price_uzs ?? product.purchase_price)}
                                        </Td>
                                        <Td align="right" className="font-mono font-semibold whitespace-nowrap">
                                            {formatMoney(product.selling_price_uzs ?? product.selling_price)}
                                        </Td>
                                        <Td className="text-xs">{product.supplier?.name ?? '—'}</Td>
                                        <Td align="right">
                                            <div className="flex justify-end gap-1">
                                                <LinkButton href={route('products.adjust-stock', product.id)} variant="ghost" size="sm" title="Kirim / chiqim" icon={<PackagePlus className="size-4 text-emerald-600" />} />
                                                <LinkButton href={route('products.show', product.id)} variant="ghost" size="sm" title="Ko'rish" icon={<Eye className="size-4" />} />
                                                <LinkButton href={route('products.edit', product.id)} variant="ghost" size="sm" title="Tahrirlash" icon={<Pencil className="size-4" />} />
                                                <button
                                                    type="button"
                                                    title="O'chirish"
                                                    onClick={() => confirmDelete(route('products.destroy', product.id), `${product.name} mahsulotini o'chirmoqchimisiz?`)}
                                                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </Td>
                                    </Tr>
                                );
                            })}
                        </tbody>
                    </Table>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-2 dark:border-slate-800">
                    <label className="flex items-center gap-2 text-xs text-slate-500">
                        Sahifada
                        <Select value={filters.per_page ?? '30'} onChange={(e) => apply({ per_page: e.target.value })} className="h-8 w-20 text-xs">
                            {[10, 25, 30, 50, 100].map((n) => (
                                <option key={n}>{n}</option>
                            ))}
                        </Select>
                    </label>
                </div>
                <Pagination links={products.links} />
            </Card>
        </AppLayout>
    );
}
