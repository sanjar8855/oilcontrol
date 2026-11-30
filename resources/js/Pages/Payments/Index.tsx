import { Link } from '@inertiajs/react';
import { AlertTriangle, CreditCard, Eye, Plus, Receipt } from 'lucide-react';
import { useState } from 'react';
import { Badge, Card, CardHeader, cx, EmptyState, LinkButton, PageHeader, Pagination, StatCard, Table, Td, Th, Tr } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, PAYMENT_METHOD_LABELS, today } from '@/lib/format';
import type { Num, Paginated, Payment, ServiceLog } from '@/types';

interface Props {
    payments: Paginated<Payment>;
    debtLogs: ServiceLog[];
    summary: { total_debt: number; debtors: number; overdue: number; month_collected: number; by_method: Record<string, Num> };
    [key: string]: unknown;
}

export default function PaymentsIndex({ payments, debtLogs, summary }: Props) {
    const [tab, setTab] = useState<'debts' | 'payments'>(debtLogs.length > 0 ? 'debts' : 'payments');
    const now = today();

    return (
        <AppLayout title="To'lovlar va nasiya">
            <PageHeader
                title="To'lovlar va nasiya"
                description="Qarzdor mijozlar, nasiya muddatlari va qabul qilingan to'lovlar"
                actions={
                    <LinkButton href={route('payments.create')} variant="primary" icon={<Plus className="size-4" />}>
                        To'lov qabul qilish
                    </LinkButton>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Umumiy nasiya qoldig'i" value={formatMoney(summary.total_debt)} tone={summary.total_debt > 0 ? 'amber' : 'slate'} hint={`${summary.debtors} ta qarzli servis`} />
                <StatCard label="Muddati o'tgan" value={summary.overdue} tone={summary.overdue > 0 ? 'red' : 'slate'} hint="Nasiya muddati o'tib ketgan" icon={<AlertTriangle className="size-4" />} />
                <StatCard label="Bu oy yig'ildi" value={formatMoney(summary.month_collected)} tone="emerald" />
                <Card className="p-4">
                    <div className="text-xs text-slate-500">Bu oy to'lov usullari</div>
                    <div className="mt-2 space-y-1">
                        {Object.keys(summary.by_method).length === 0 && <div className="text-xs text-slate-400">Hali to'lov yo'q</div>}
                        {Object.entries(summary.by_method).map(([method, total]) => (
                            <div key={method} className="flex items-center justify-between text-xs">
                                <span>{PAYMENT_METHOD_LABELS[method] ?? method}</span>
                                <span className="font-mono font-bold">{formatMoney(total)}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm dark:bg-slate-900">
                {(
                    [
                        ['debts', `Qarzdorlar (${debtLogs.length})`],
                        ['payments', "To'lovlar tarixi"],
                    ] as const
                ).map(([key, label]) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => setTab(key)}
                        className={cx('flex-1 rounded-md px-3 py-1.5 font-semibold', tab === key ? 'bg-white shadow-xs dark:bg-slate-800' : 'text-slate-500')}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {tab === 'debts' ? (
                <Card className="overflow-hidden">
                    <CardHeader title="Qarzi qolgan servislar" description="Nasiya muddati bo'yicha tartiblangan" />
                    {debtLogs.length === 0 ? (
                        <EmptyState icon={<Receipt className="size-6" />} title="Qarzdor yo'q 🎉" />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Mijoz / avtomobil</Th>
                                    <Th>Servis sanasi</Th>
                                    <Th>Muddat</Th>
                                    <Th align="right">Jami</Th>
                                    <Th align="right">Qarz</Th>
                                    <Th align="right" />
                                </tr>
                            </thead>
                            <tbody>
                                {debtLogs.map((log) => {
                                    const overdue = !!log.due_date && log.due_date.slice(0, 10) < now;
                                    return (
                                        <Tr key={log.id}>
                                            <Td>
                                                <div className="flex items-center gap-2">
                                                    <PlateBadge plate={log.vehicle?.plate_number ?? null} />
                                                    <span>
                                                        <span className="block text-xs font-semibold">{log.vehicle?.client?.name}</span>
                                                        <span className="block font-mono text-[11px] text-slate-500">{log.vehicle?.client?.phone}</span>
                                                    </span>
                                                </div>
                                            </Td>
                                            <Td className="text-xs whitespace-nowrap">
                                                <Link href={route('service-logs.show', log.id)} className="hover:text-amber-600">
                                                    {formatDate(log.service_date)}
                                                </Link>
                                            </Td>
                                            <Td>{log.due_date ? <Badge tone={overdue ? 'red' : 'amber'}>{formatDate(log.due_date)}</Badge> : <span className="text-xs text-slate-400">—</span>}</Td>
                                            <Td align="right" className="font-mono text-xs">
                                                {formatMoney(log.total_amount)}
                                            </Td>
                                            <Td align="right" className="font-mono font-bold text-red-600">
                                                {formatMoney(log.remaining_amount)}
                                            </Td>
                                            <Td align="right">
                                                <LinkButton href={route('payments.create', { service_log_id: log.id })} size="sm" variant="dark" icon={<CreditCard className="size-3.5" />}>
                                                    Undirish
                                                </LinkButton>
                                            </Td>
                                        </Tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    )}
                </Card>
            ) : (
                <Card className="overflow-hidden">
                    {payments.data.length === 0 ? (
                        <EmptyState icon={<Receipt className="size-6" />} title="Hali to'lovlar yo'q" />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Sana</Th>
                                    <Th>Mijoz</Th>
                                    <Th>Usul</Th>
                                    <Th>Qabul qildi</Th>
                                    <Th align="right">Summa</Th>
                                    <Th align="right" />
                                </tr>
                            </thead>
                            <tbody>
                                {payments.data.map((payment) => (
                                    <Tr key={payment.id}>
                                        <Td className="text-xs whitespace-nowrap">{formatDate(payment.payment_date)}</Td>
                                        <Td>
                                            <div className="text-xs font-semibold">{payment.service_log?.vehicle?.client?.name}</div>
                                            <div className="font-mono text-[11px] text-slate-500">{payment.service_log?.vehicle?.plate_number}</div>
                                        </Td>
                                        <Td>
                                            <Badge tone="emerald">{PAYMENT_METHOD_LABELS[payment.payment_method] ?? payment.payment_method}</Badge>
                                        </Td>
                                        <Td className="text-xs">{payment.user?.name ?? '—'}</Td>
                                        <Td align="right" className="font-mono font-bold">
                                            {formatMoney(payment.amount)}
                                        </Td>
                                        <Td align="right">
                                            <LinkButton href={route('payments.show', payment.id)} variant="ghost" size="sm" icon={<Eye className="size-4" />} title="Ko'rish" />
                                        </Td>
                                    </Tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                    <Pagination links={payments.links} />
                </Card>
            )}
        </AppLayout>
    );
}
