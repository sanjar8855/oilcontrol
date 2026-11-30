import { Link, router } from '@inertiajs/react';
import { Eye, PackagePlus, Pencil } from 'lucide-react';
import SearchInput from '@/Components/SearchInput';
import { Card, cx, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney, formatQty, num } from '@/lib/format';
import type { Category, Paginated, Product } from '@/types';

interface Filters {
    stock_status?: string;
    search?: string;
}

export default function CategoriesShow({ category, products, filters }: { category: Category; products: Paginated<Product>; filters: Filters }) {
    const setStatus = (stock_status: string) => {
        const query = Object.fromEntries(Object.entries({ ...filters, stock_status }).filter(([, v]) => v));
        router.get(route('categories.show', category.id), query, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <AppLayout title={category.name}>
            <PageHeader
                title={category.name}
                description={category.description ?? undefined}
                back={route('categories.index')}
                actions={
                    <LinkButton href={route('categories.edit', category.id)} icon={<Pencil className="size-4" />}>
                        Tahrirlash
                    </LinkButton>
                }
            />
            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <SearchInput value={filters.search} placeholder="Mahsulot nomi…" />
                    <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
                        {(
                            [
                                ['', 'Barchasi'],
                                ['in_stock', 'Yetarli'],
                                ['low', 'Kam'],
                                ['out', 'Tugagan'],
                            ] as const
                        ).map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => setStatus(value)}
                                className={cx('rounded-md px-2.5 py-1.5 font-semibold', (filters.stock_status ?? '') === value ? 'bg-white shadow-2xs dark:bg-slate-950' : 'text-slate-500')}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                    <span className="ml-auto text-xs text-slate-500">Jami: {products.total} ta</span>
                </div>
                {products.data.length === 0 ? (
                    <EmptyState title={filters.search || filters.stock_status ? 'Filtrga mos mahsulot topilmadi' : "Bu kategoriyada hali mahsulot yo'q"} />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Mahsulot</Th>
                                <Th align="right">Qoldiq</Th>
                                <Th align="right">Kirim</Th>
                                <Th align="right">Sotuv</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {products.data.map((product) => {
                                const stock = num(product.stock_quantity);
                                const low = stock <= num(product.min_stock_level);
                                return (
                                    <Tr key={product.id}>
                                        <Td>
                                            <Link href={route('products.show', product.id)} className="font-semibold hover:text-amber-600">
                                                {product.name}
                                            </Link>
                                            <div className="font-mono text-[11px] text-slate-500">{product.sku ?? '—'}</div>
                                        </Td>
                                        <Td align="right" className={cx('font-mono font-bold', stock <= 0 ? 'text-red-600' : low ? 'text-amber-600' : '')}>
                                            {formatQty(stock, product.unit)}
                                        </Td>
                                        <Td align="right" className="font-mono text-xs">
                                            {formatMoney(product.purchase_price_uzs ?? product.purchase_price)}
                                        </Td>
                                        <Td align="right" className="font-mono font-semibold">
                                            {formatMoney(product.selling_price_uzs ?? product.selling_price)}
                                        </Td>
                                        <Td align="right">
                                            <div className="flex justify-end gap-1">
                                                <LinkButton href={route('products.adjust-stock', product.id)} variant="ghost" size="sm" icon={<PackagePlus className="size-4 text-emerald-600" />} title="Kirim / chiqim" />
                                                <LinkButton href={route('products.show', product.id)} variant="ghost" size="sm" icon={<Eye className="size-4" />} title="Ko'rish" />
                                            </div>
                                        </Td>
                                    </Tr>
                                );
                            })}
                        </tbody>
                    </Table>
                )}
                <Pagination links={products.links} />
            </Card>
        </AppLayout>
    );
}
