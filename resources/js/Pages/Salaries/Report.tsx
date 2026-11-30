import { router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Button, Card, CardHeader, EmptyState, Input, PageHeader, StatCard, Table, Td, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, num } from '@/lib/format';
import type { Salary, User } from '@/types';

type Employee = User & { salaries: Salary[] };

const total = (s: Salary) => num(s.amount) + num(s.bonus) - num(s.deduction);

export default function SalariesReport({ employees, filters }: { employees: Employee[]; filters: { start_date?: string; end_date?: string } }) {
    const [range, setRange] = useState({ start_date: filters.start_date ?? '', end_date: filters.end_date ?? '' });
    const grand = employees.reduce((sum, e) => sum + e.salaries.reduce((s, x) => s + total(x), 0), 0);

    const apply = (e: FormEvent) => {
        e.preventDefault();
        router.get(route('salaries.report'), Object.fromEntries(Object.entries(range).filter(([, v]) => v)), { preserveState: true });
    };

    return (
        <AppLayout title="Maosh hisoboti">
            <PageHeader title="Maosh hisoboti" description="Xodimlar bo'yicha to'langan maoshlar" back={route('salaries.index')} />

            <Card padded>
                <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
                    <label className="text-xs font-semibold">
                        Dan
                        <Input type="date" value={range.start_date} onChange={(e) => setRange({ ...range, start_date: e.target.value })} className="mt-1 w-44" />
                    </label>
                    <label className="text-xs font-semibold">
                        Gacha
                        <Input type="date" value={range.end_date} onChange={(e) => setRange({ ...range, end_date: e.target.value })} className="mt-1 w-44" />
                    </label>
                    <Button type="submit" variant="dark">
                        Ko'rsatish
                    </Button>
                </form>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
                <StatCard label="Jami to'langan" value={formatMoney(grand)} tone="emerald" />
                <StatCard label="Xodimlar" value={employees.length} />
            </div>

            {employees.length === 0 ? (
                <Card>
                    <EmptyState title="Xodimlar topilmadi" />
                </Card>
            ) : (
                employees.map((employee) => {
                    const sum = employee.salaries.reduce((s, x) => s + total(x), 0);
                    return (
                        <Card key={employee.id} className="overflow-hidden">
                            <CardHeader
                                title={employee.name}
                                description={`${employee.position ?? 'Lavozim ko\'rsatilmagan'} · oklad ${formatMoney(employee.salary)}`}
                                actions={<span className="font-mono text-sm font-bold">{formatMoney(sum)}</span>}
                            />
                            {employee.salaries.length === 0 ? (
                                <p className="px-5 py-4 text-sm text-slate-500">Bu davrda to'lov yo'q</p>
                            ) : (
                                <Table className="text-xs">
                                    <thead>
                                        <tr>
                                            <Th>Oy</Th>
                                            <Th>Sana</Th>
                                            <Th align="right">Oklad</Th>
                                            <Th align="right">Bonus</Th>
                                            <Th align="right">Ushlab qolish</Th>
                                            <Th align="right">Jami</Th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {employee.salaries.map((salary) => (
                                            <tr key={salary.id}>
                                                <Td className="font-mono">{salary.month}</Td>
                                                <Td>{formatDate(salary.payment_date)}</Td>
                                                <Td align="right" className="font-mono">
                                                    {formatMoney(salary.amount)}
                                                </Td>
                                                <Td align="right" className="font-mono text-emerald-600">
                                                    {formatMoney(salary.bonus)}
                                                </Td>
                                                <Td align="right" className="font-mono text-red-600">
                                                    {formatMoney(salary.deduction)}
                                                </Td>
                                                <Td align="right" className="font-mono font-bold">
                                                    {formatMoney(total(salary))}
                                                </Td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Card>
                    );
                })
            )}
        </AppLayout>
    );
}
