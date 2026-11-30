import { router } from '@inertiajs/react';
import { BarChart3, CheckCircle2, Eye, HandCoins, Plus, Trash2 } from 'lucide-react';
import { Badge, Card, CardHeader, confirmDelete, EmptyState, Input, LinkButton, PageHeader, Pagination, ProgressBar, StatCard, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, num, PAYMENT_METHOD_LABELS } from '@/lib/format';
import { useRole } from '@/lib/permissions';
import type { Paginated, Salary } from '@/types';

interface PayrollRow {
    id: number;
    name: string;
    position: string | null;
    salary: number;
    branch: string | null;
    employment_status: string;
    paid: boolean;
}

interface Props {
    salaries: Paginated<Salary & { paid_by?: { name: string } | null }>;
    payroll: PayrollRow[];
    month: string;
    summary: { month_total: number; planned_total: number };
    filters: { month?: string };
    [key: string]: unknown;
}

const total = (s: Salary) => num(s.amount) + num(s.bonus) - num(s.deduction);

export default function SalariesIndex({ salaries, payroll, month, summary }: Props) {
    const role = useRole();
    const paidCount = payroll.filter((p) => p.paid).length;
    const percent = payroll.length ? Math.round((paidCount / payroll.length) * 100) : 0;

    return (
        <AppLayout title="Oylik maoshlar">
            <PageHeader
                title="Oylik maoshlar"
                description="Xodimlar vedomosti: kimga to'landi, kimga qoldi"
                actions={
                    <>
                        <LinkButton href={route('salaries.report')} icon={<BarChart3 className="size-4" />}>
                            Hisobot
                        </LinkButton>
                        <LinkButton href={route('salaries.create', { month })} variant="primary" icon={<Plus className="size-4" />}>
                            Maosh to'lash
                        </LinkButton>
                    </>
                }
            />

            <div className="flex flex-wrap items-center gap-3">
                <label className="text-sm font-semibold">Oy:</label>
                <Input type="month" value={month} onChange={(e) => router.get(route('salaries.index'), { month: e.target.value }, { preserveState: true })} className="w-44" />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard label="Shu oy to'landi" value={formatMoney(summary.month_total)} tone="emerald" />
                <StatCard label="Rejadagi fond (oklad)" value={formatMoney(summary.planned_total)} />
                <Card className="p-4">
                    <div className="text-xs text-slate-500">Vedomost bajarilishi</div>
                    <div className="mt-1 font-mono text-2xl font-bold">
                        {paidCount} / {payroll.length}
                    </div>
                    <div className="mt-2">
                        <ProgressBar value={percent} tone={percent === 100 ? 'emerald' : 'amber'} />
                    </div>
                </Card>
            </div>

            <Card className="overflow-hidden">
                <CardHeader title="Vedomost" description="Okladi belgilangan faol xodimlar" />
                {payroll.length === 0 ? (
                    <EmptyState title="Okladi belgilangan xodim yo'q" description="Xodimlar bo'limida xodimga oylik maosh miqdorini kiriting." />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Xodim</Th>
                                <Th>Filial</Th>
                                <Th align="right">Oklad</Th>
                                <Th align="center">Holat</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {payroll.map((row) => (
                                <Tr key={row.id}>
                                    <Td>
                                        <div className="font-semibold">{row.name}</div>
                                        <div className="text-xs text-slate-500">{row.position ?? '—'}</div>
                                    </Td>
                                    <Td className="text-xs">{row.branch ?? '—'}</Td>
                                    <Td align="right" className="font-mono">
                                        {formatMoney(row.salary)}
                                    </Td>
                                    <Td align="center">
                                        {row.paid ? (
                                            <Badge tone="emerald">
                                                <CheckCircle2 className="size-3" /> To'langan
                                            </Badge>
                                        ) : row.employment_status === 'on_leave' ? (
                                            <Badge>Ta'tilda</Badge>
                                        ) : (
                                            <Badge tone="amber">Kutilmoqda</Badge>
                                        )}
                                    </Td>
                                    <Td align="right">
                                        {!row.paid && (
                                            <LinkButton href={route('salaries.create', { user_id: row.id, month })} size="sm" variant="dark" icon={<HandCoins className="size-3.5" />}>
                                                To'lash
                                            </LinkButton>
                                        )}
                                    </Td>
                                </Tr>
                            ))}
                        </tbody>
                    </Table>
                )}
            </Card>

            <Card className="overflow-hidden">
                <CardHeader title="To'lovlar tarixi" />
                {salaries.data.length === 0 ? (
                    <EmptyState title="To'lovlar yo'q" />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Sana</Th>
                                <Th>Xodim</Th>
                                <Th>Oy</Th>
                                <Th>Usul</Th>
                                <Th align="right">Jami</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {salaries.data.map((salary) => (
                                <Tr key={salary.id}>
                                    <Td className="text-xs whitespace-nowrap">{formatDate(salary.payment_date)}</Td>
                                    <Td>
                                        <div className="font-medium">{salary.user?.name}</div>
                                        <div className="text-[11px] text-slate-500">To'ladi: {salary.paid_by?.name ?? '—'}</div>
                                    </Td>
                                    <Td className="font-mono text-xs">{salary.month}</Td>
                                    <Td>
                                        <Badge>{PAYMENT_METHOD_LABELS[salary.payment_method] ?? salary.payment_method}</Badge>
                                    </Td>
                                    <Td align="right" className="font-mono whitespace-nowrap">
                                        <div className="font-bold">{formatMoney(total(salary))}</div>
                                        {(num(salary.bonus) > 0 || num(salary.deduction) > 0) && (
                                            <div className="text-[11px] text-slate-500">
                                                {num(salary.bonus) > 0 && <span className="text-emerald-600">+{formatMoney(salary.bonus)} </span>}
                                                {num(salary.deduction) > 0 && <span className="text-red-600">−{formatMoney(salary.deduction)}</span>}
                                            </div>
                                        )}
                                    </Td>
                                    <Td align="right">
                                        <div className="flex justify-end gap-1">
                                            <LinkButton href={route('salaries.show', salary.id)} variant="ghost" size="sm" icon={<Eye className="size-4" />} title="Ko'rish" />
                                            {(role === 'director' || role === 'superadmin') && (
                                                <button
                                                    type="button"
                                                    title="O'chirish"
                                                    onClick={() => confirmDelete(route('salaries.destroy', salary.id), "Maosh yozuvini o'chirmoqchimisiz?")}
                                                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            )}
                                        </div>
                                    </Td>
                                </Tr>
                            ))}
                        </tbody>
                    </Table>
                )}
                <Pagination links={salaries.links} />
            </Card>
        </AppLayout>
    );
}
