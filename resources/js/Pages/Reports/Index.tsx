import { Link, usePage } from '@inertiajs/react';
import { BellRing, GitCompareArrows } from 'lucide-react';
import BarList from '@/Components/BarList';
import DateRangeFilter from '@/Components/DateRangeFilter';
import { Card, CardHeader, LinkButton, PageHeader, StatCard, Table, Td, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney, formatNumber, formatQty, num, PAYMENT_METHOD_LABELS } from '@/lib/format';
import type { Num } from '@/types';

interface Props {
    filters: { date_from: string; date_to: string };
    summary: { sales_count: number; revenue: number; labor_revenue: number; cogs: number; expenses: number; net_profit: number; credit_extended: number };
    paymentsByMethod: Record<string, number>;
    topProducts: { id: number; name: string; unit: string; total_quantity: Num; total_revenue: Num }[];
    salesByMake: { make: string; services_count: number; total_revenue: Num }[];
    inventory: { total_products: number; total_value: number; low_stock_count: number; out_of_stock_count: number };
    [key: string]: unknown;
}

export default function ReportsIndex({ filters, summary, paymentsByMethod, topProducts, salesByMake, inventory }: Props) {
    const { subscription, auth } = usePage().props;
    const canCompare = (subscription?.plan === 'pro' || subscription?.plan === 'maxsus') && (auth.user?.role === 'director' || auth.user?.role === 'superadmin');
    const avgTicket = summary.sales_count ? summary.revenue / summary.sales_count : 0;
    const margin = summary.revenue ? (summary.net_profit / summary.revenue) * 100 : 0;
    const paymentsTotal = Object.values(paymentsByMethod).reduce((s, v) => s + num(v), 0);

    return (
        <AppLayout title="Hisobotlar">
            <PageHeader
                title="Moliyaviy hisobot"
                description="Daromad, FIFO tannarx, xarajat va sof foyda — tanlangan davr bo'yicha"
                actions={
                    <>
                        <LinkButton href={route('reports.reminders')} icon={<BellRing className="size-4" />}>
                            Eslatma effektivligi
                        </LinkButton>
                        {canCompare && (
                            <LinkButton href={route('reports.branches')} icon={<GitCompareArrows className="size-4" />}>
                                Filiallar
                            </LinkButton>
                        )}
                    </>
                }
            />

            <DateRangeFilter routeName="reports.index" from={filters.date_from} to={filters.date_to} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Daromad" value={formatMoney(summary.revenue)} hint={`${summary.sales_count} ta savdo · o'rtacha chek ${formatMoney(avgTicket)}`} />
                <StatCard label="Tannarx (COGS)" value={formatMoney(summary.cogs)} hint={`Ish haqi tushumi: ${formatMoney(summary.labor_revenue)}`} />
                <StatCard label="Xarajatlar" value={formatMoney(summary.expenses)} tone="red" />
                <StatCard
                    label="Sof foyda"
                    value={`${summary.net_profit >= 0 ? '+' : '−'}${formatMoney(Math.abs(summary.net_profit))}`}
                    tone={summary.net_profit >= 0 ? 'emerald' : 'red'}
                    hint={`Rentabellik: ${margin.toFixed(1)}%`}
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader title="To'lov usullari" description={`Jami qabul qilingan: ${formatMoney(paymentsTotal)} · nasiyaga berilgan: ${formatMoney(summary.credit_extended)}`} />
                    <div className="p-5">
                        <BarList
                            items={Object.entries(paymentsByMethod)
                                .sort(([, a], [, b]) => num(b) - num(a))
                                .map(([method, total]) => ({ key: method, label: PAYMENT_METHOD_LABELS[method] ?? method, value: num(total), hint: paymentsTotal ? `${Math.round((num(total) / paymentsTotal) * 100)}%` : undefined }))}
                            format={(v) => formatMoney(v)}
                        />
                    </div>
                </Card>

                <Card>
                    <CardHeader title="Avtomobil markalari bo'yicha" description="Qaysi mashinalar ko'proq daromad keltiradi" />
                    <div className="p-5">
                        <BarList
                            items={salesByMake.slice(0, 8).map((row) => ({ key: row.make, label: row.make, value: num(row.total_revenue), hint: `${row.services_count} ta` }))}
                            format={(v) => formatMoney(v)}
                        />
                    </div>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="overflow-hidden lg:col-span-2">
                    <CardHeader title="Eng ko'p sotilgan mahsulotlar" />
                    {topProducts.length === 0 ? (
                        <p className="px-5 py-6 text-center text-sm text-slate-500">Bu davrda savdo yo'q</p>
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>#</Th>
                                    <Th>Mahsulot</Th>
                                    <Th align="right">Sotildi</Th>
                                    <Th align="right">Tushum</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {topProducts.map((product, i) => (
                                    <tr key={product.id}>
                                        <Td className="font-mono text-slate-400">{i + 1}</Td>
                                        <Td>
                                            <Link href={route('products.show', product.id)} className="font-medium hover:text-amber-600">
                                                {product.name}
                                            </Link>
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatQty(product.total_quantity, product.unit)}
                                        </Td>
                                        <Td align="right" className="font-mono font-semibold">
                                            {formatMoney(product.total_revenue)}
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card>

                <Card>
                    <CardHeader title="Ombor holati" description="Joriy holat (davrga bog'liq emas)" />
                    <dl className="divide-y divide-slate-100 px-5 text-sm dark:divide-slate-800">
                        {(
                            [
                                ['Mahsulotlar', formatNumber(inventory.total_products)],
                                ['Ombor qiymati', formatMoney(inventory.total_value)],
                                ['Kam qolgan', formatNumber(inventory.low_stock_count)],
                                ['Tugagan', formatNumber(inventory.out_of_stock_count)],
                            ] as const
                        ).map(([label, value]) => (
                            <div key={label} className="flex justify-between py-3">
                                <dt className="text-slate-500">{label}</dt>
                                <dd className="font-mono font-semibold">{value}</dd>
                            </div>
                        ))}
                    </dl>
                    <div className="px-5 pb-5">
                        <LinkButton href={route('products.index', { stock_status: 'low' })} size="sm" className="w-full">
                            Kam qolganlarni ko'rish
                        </LinkButton>
                    </div>
                </Card>
            </div>
        </AppLayout>
    );
}
