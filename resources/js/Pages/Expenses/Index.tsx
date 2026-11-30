import { router } from '@inertiajs/react';
import { Pencil, Plus, Trash2, Wallet, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardHeader, confirmDelete, EmptyState, Input, LinkButton, PageHeader, Pagination, ProgressBar, Select, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, num } from '@/lib/format';
import type { Category, Expense, Num, Paginated } from '@/types';

interface Props {
    expenses: Paginated<Expense>;
    filters: { category?: string; from_date?: string; to_date?: string };
    statistics: { total: Num; by_category: { category: string; total: Num }[] };
    categories: Category[];
    [key: string]: unknown;
}

export default function ExpensesIndex({ expenses, filters, statistics, categories }: Props) {
    const [local, setLocal] = useState({ category: filters.category ?? '', from_date: filters.from_date ?? '', to_date: filters.to_date ?? '' });
    const total = num(statistics.total);
    const active = !!(filters.category || filters.from_date || filters.to_date);

    const apply = (e?: FormEvent) => {
        e?.preventDefault();
        const query = Object.fromEntries(Object.entries(local).filter(([, v]) => v));
        router.get(route('expenses.index'), query, { preserveState: true, preserveScroll: true });
    };

    return (
        <AppLayout title="Xarajatlar">
            <PageHeader
                title="Xarajatlar"
                description="Ijara, kommunal, ish haqi va boshqa operatsion xarajatlar — sof foydani hisoblash uchun"
                actions={
                    <LinkButton href={route('expenses.create')} variant="primary" icon={<Plus className="size-4" />}>
                        Xarajat qo'shish
                    </LinkButton>
                }
            />

            <div className="grid gap-6 lg:grid-cols-3">
                <Card padded>
                    <div className="text-xs text-slate-500">{active ? 'Tanlangan davr bo\'yicha' : 'Jami xarajatlar'}</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-red-600">{formatMoney(total)}</div>
                    <div className="mt-4 space-y-2.5">
                        {statistics.by_category.map((row) => {
                            const value = num(row.total);
                            return (
                                <div key={row.category}>
                                    <div className="mb-1 flex justify-between text-xs">
                                        <span>{row.category}</span>
                                        <span className="font-mono font-semibold">{formatMoney(value)}</span>
                                    </div>
                                    <ProgressBar value={total ? (value / total) * 100 : 0} tone="red" />
                                </div>
                            );
                        })}
                    </div>
                </Card>

                <Card className="overflow-hidden lg:col-span-2">
                    <CardHeader title="Filtr" />
                    <form onSubmit={apply} className="grid gap-3 p-4 sm:grid-cols-4">
                        <Select value={local.category} onChange={(e) => setLocal({ ...local, category: e.target.value })}>
                            <option value="">Barcha kategoriyalar</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.name}>
                                    {c.name}
                                </option>
                            ))}
                        </Select>
                        <Input type="date" value={local.from_date} onChange={(e) => setLocal({ ...local, from_date: e.target.value })} aria-label="Dan" />
                        <Input type="date" value={local.to_date} onChange={(e) => setLocal({ ...local, to_date: e.target.value })} aria-label="Gacha" />
                        <div className="flex gap-2">
                            <Button type="submit" variant="dark" className="flex-1">
                                Qo'llash
                            </Button>
                            {active && <LinkButton href={route('expenses.index')} variant="ghost" icon={<X className="size-4" />} title="Tozalash" />}
                        </div>
                    </form>

                    {expenses.data.length === 0 ? (
                        <EmptyState icon={<Wallet className="size-6" />} title="Xarajatlar topilmadi" />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Sana</Th>
                                    <Th>Nomi</Th>
                                    <Th>Kategoriya</Th>
                                    <Th align="right">Summa</Th>
                                    <Th align="right" />
                                </tr>
                            </thead>
                            <tbody>
                                {expenses.data.map((expense) => (
                                    <Tr key={expense.id}>
                                        <Td className="text-xs whitespace-nowrap">{formatDate(expense.expense_date)}</Td>
                                        <Td>
                                            <div className="font-medium">{expense.title}</div>
                                            <div className="text-[11px] text-slate-500">
                                                {[expense.payment_method, expense.receipt_number && `№${expense.receipt_number}`, expense.branch?.name].filter(Boolean).join(' · ')}
                                            </div>
                                        </Td>
                                        <Td>
                                            <Badge>{expense.category}</Badge>
                                        </Td>
                                        <Td align="right" className="font-mono font-bold whitespace-nowrap">
                                            {formatMoney(expense.amount)}
                                        </Td>
                                        <Td align="right">
                                            <div className="flex justify-end gap-1">
                                                <LinkButton href={route('expenses.edit', expense.id)} variant="ghost" size="sm" icon={<Pencil className="size-4" />} title="Tahrirlash" />
                                                <button
                                                    type="button"
                                                    title="O'chirish"
                                                    onClick={() => confirmDelete(route('expenses.destroy', expense.id), `${expense.title} xarajatini o'chirmoqchimisiz?`)}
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
                    <Pagination links={expenses.links} />
                </Card>
            </div>
        </AppLayout>
    );
}
