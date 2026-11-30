import { Link } from '@inertiajs/react';
import { Eye, Pencil, Plus, Trash2, Truck } from 'lucide-react';
import SearchInput from '@/Components/SearchInput';
import { Badge, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, Tr } from '@/Components/ui';
import SupplierBalances from '@/Components/SupplierBalances';
import AppLayout from '@/Layouts/AppLayout';
import type { Paginated, Supplier } from '@/types';

type SupplierRow = Supplier & { balances?: Record<string, number> };

export default function SuppliersIndex({ suppliers, filters }: { suppliers: Paginated<SupplierRow>; filters: { search?: string } }) {
    return (
        <AppLayout title="Ta'minotchilar">
            <PageHeader
                title="Ta'minotchilar"
                description="Dilerlar, ulardan olingan tovarlar va qarz balansi (UZS / USD)"
                actions={
                    <LinkButton href={route('suppliers.create')} variant="primary" icon={<Plus className="size-4" />}>
                        Yangi ta'minotchi
                    </LinkButton>
                }
            />

            <Card className="overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <span className="text-xs text-slate-500">Jami: {suppliers.total} ta</span>
                    <SearchInput value={filters.search} placeholder="Nomi yoki telefon…" />
                </div>
                {suppliers.data.length === 0 ? (
                    <EmptyState icon={<Truck className="size-6" />} title="Ta'minotchilar yo'q" />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Nomi</Th>
                                <Th>Telefon</Th>
                                <Th align="right">Mahsulotlar</Th>
                                <Th align="right">Qarz balansi</Th>
                                <Th>Holat</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {suppliers.data.map((supplier) => (
                                <Tr key={supplier.id}>
                                    <Td>
                                        <Link href={route('suppliers.show', supplier.id)} className="font-semibold hover:text-amber-600">
                                            {supplier.name}
                                        </Link>
                                        {supplier.contact_person && <div className="text-xs text-slate-500">{supplier.contact_person}</div>}
                                    </Td>
                                    <Td className="font-mono text-xs">{supplier.phone ?? '—'}</Td>
                                    <Td align="right">{supplier.products_count ?? 0} ta</Td>
                                    <Td align="right">
                                        <SupplierBalances balances={supplier.balances} />
                                    </Td>
                                    <Td>{supplier.is_active ? <Badge tone="emerald">Faol</Badge> : <Badge>Nofaol</Badge>}</Td>
                                    <Td align="right">
                                        <div className="flex justify-end gap-1">
                                            <LinkButton href={route('suppliers.show', supplier.id)} variant="ghost" size="sm" icon={<Eye className="size-4" />} title="Ko'rish" />
                                            <LinkButton href={route('suppliers.edit', supplier.id)} variant="ghost" size="sm" icon={<Pencil className="size-4" />} title="Tahrirlash" />
                                            <button
                                                type="button"
                                                title="O'chirish"
                                                onClick={() => confirmDelete(route('suppliers.destroy', supplier.id), `${supplier.name} ta'minotchini o'chirmoqchimisiz?`)}
                                                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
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
                <Pagination links={suppliers.links} />
            </Card>
        </AppLayout>
    );
}
