import { Link } from '@inertiajs/react';
import { AlertTriangle, ArrowRight, BellRing, Send, UserPlus } from 'lucide-react';
import { useState } from 'react';
import QuickClientModal from '@/Components/QuickClientModal';
import { Badge, Button, Card, CardHeader, EmptyState, ProgressBar, StatCard, Table, Td, Th, Tr } from '@/Components/ui';
import VehicleSearchHero, { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatKm, formatMoney, formatNumber, formatQty, num, PAYMENT_STATUS_LABELS, PLAN_LABELS } from '@/lib/format';
import { useCan } from '@/lib/permissions';
import type { CarMakeGroup, Num, Product, Reminder, ServiceLog } from '@/types';

interface Stats {
    total_clients: number;
    telegram_linked_clients: number;
    total_vehicles: number;
    subscription_plan: string;
    days_remaining: number | null;
    total_products: number;
    low_stock_products: number;
    inventory_value: number;
    monthly_revenue: number;
    monthly_services: number;
    monthly_cogs: number;
    monthly_expenses: number;
    profit_loss: number;
    total_debt: number;
    debtors_count: number;
}

interface Props {
    stats: Stats;
    recentServiceLogs: ServiceLog[];
    upcomingReminders: (Reminder & { service_log: ServiceLog })[];
    lowStockProducts: Pick<Product, 'id' | 'name' | 'unit' | 'stock_quantity' | 'min_stock_level'>[];
    carMakeGroups: CarMakeGroup[];
    [key: string]: unknown;
}

const STATUS_TONE = { paid: 'emerald', partial: 'amber', unpaid: 'red' } as const;

export default function Dashboard({ stats, recentServiceLogs, upcomingReminders, lowStockProducts, carMakeGroups }: Props) {
    const can = useCan();
    const [quickPlate, setQuickPlate] = useState<string | null>(null);
    const linkedPercent = stats.total_clients > 0 ? Math.round((stats.telegram_linked_clients / stats.total_clients) * 100) : 0;
    const isProfit = stats.profit_loss >= 0;

    return (
        <AppLayout title="Bosh sahifa">
            {can('vehicles.manage') && <VehicleSearchHero onAddWithPlate={setQuickPlate} />}

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white">Ustaxona boshqaruv paneli</h1>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Joriy oy: servis tushumi, FIFO tannarx, sof foyda, mijozlar nasiyasi va yaqinlashayotgan Telegram eslatmalar
                    </p>
                </div>
                {can('clients.manage') && (
                    <Button variant="secondary" icon={<UserPlus className="size-4" />} onClick={() => setQuickPlate('')}>
                        Yangi mijoz
                    </Button>
                )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    label="Oylik daromad (tovar + ish haqi)"
                    value={formatMoney(stats.monthly_revenue)}
                    hint={
                        <>
                            {stats.monthly_services} ta servis · FIFO tannarx: <span className="font-mono">{formatMoney(stats.monthly_cogs)}</span>
                        </>
                    }
                />
                <StatCard
                    label="Sof foyda (daromad − tannarx − xarajat)"
                    value={`${isProfit ? '+' : '−'}${formatMoney(Math.abs(stats.profit_loss))}`}
                    tone={isProfit ? 'emerald' : 'red'}
                    hint={
                        <>
                            Xarajatlar: <span className="font-mono">{formatMoney(stats.monthly_expenses)}</span>
                        </>
                    }
                />
                <StatCard
                    label="Ombor qiymati"
                    value={formatMoney(stats.inventory_value)}
                    hint={
                        <span className={stats.low_stock_products > 0 ? 'font-medium text-amber-600 dark:text-amber-400' : undefined}>
                            {stats.total_products} mahsulot · kam qolgan: {stats.low_stock_products} ta
                        </span>
                    }
                />
                <StatCard
                    label="Mijozlar nasiyasi"
                    value={formatMoney(stats.total_debt)}
                    tone={stats.total_debt > 0 ? 'amber' : 'slate'}
                    hint={`${stats.debtors_count} ta qarzdor avtomobil`}
                />
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <Card className="overflow-hidden lg:col-span-7">
                    <CardHeader
                        title="Oxirgi servis yozuvlari"
                        description="Probeg, jami summa va to'lov holati"
                        actions={
                            can('service-logs.manage') && (
                                <Link href={route('service-logs.index')} className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400">
                                    Barchasi →
                                </Link>
                            )
                        }
                    />
                    {recentServiceLogs.length === 0 ? (
                        <EmptyState title="Hali servis yozuvlari yo'q" description="Avtomobilni qidirib, birinchi savdoni kiriting." />
                    ) : (
                        <Table className="text-xs">
                            <thead>
                                <tr>
                                    <Th>Avtomobil</Th>
                                    <Th>Sana</Th>
                                    <Th align="right">Probeg</Th>
                                    <Th align="right">Summa</Th>
                                    <Th align="center">Holat</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentServiceLogs.map((log) => (
                                    <Tr key={log.id}>
                                        <Td>
                                            <Link href={route('service-logs.show', log.id)} className="block">
                                                <div className="flex items-center gap-2">
                                                    <PlateBadge plate={log.vehicle?.plate_number ?? null} />
                                                    <span className="font-semibold text-slate-900 dark:text-white">
                                                        {log.vehicle?.make} {log.vehicle?.model}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 text-[11px] text-slate-500">{log.vehicle?.client?.name}</div>
                                            </Link>
                                        </Td>
                                        <Td className="whitespace-nowrap">{formatDate(log.service_date)}</Td>
                                        <Td align="right" className="font-mono whitespace-nowrap">
                                            {formatKm(log.odometer_reading)}
                                        </Td>
                                        <Td align="right" className="font-mono font-semibold whitespace-nowrap text-slate-900 dark:text-white">
                                            {formatMoney(log.total_amount)}
                                        </Td>
                                        <Td align="center">
                                            <Badge tone={STATUS_TONE[log.payment_status] ?? 'slate'}>{PAYMENT_STATUS_LABELS[log.payment_status] ?? log.payment_status}</Badge>
                                        </Td>
                                    </Tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card>

                <div className="space-y-6 lg:col-span-5">
                    <Card>
                        <CardHeader
                            title={
                                <span className="flex items-center gap-2">
                                    <BellRing className="size-4 text-amber-500" /> Yaqin 14 kunlik eslatmalar
                                </span>
                            }
                            description="Servisdan 30 / 14 / 7 kun oldin Telegram orqali yuboriladi"
                        />
                        {upcomingReminders.length === 0 ? (
                            <EmptyState title="Navbatda eslatma yo'q" />
                        ) : (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {upcomingReminders.map((reminder) => {
                                    const vehicle = reminder.service_log?.vehicle;
                                    const linked = !!vehicle?.client?.telegram_id;
                                    return (
                                        <li key={reminder.id}>
                                            <Link
                                                href={vehicle ? route('vehicles.show', vehicle.id) : route('service-logs.show', reminder.service_log_id)}
                                                className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <PlateBadge plate={vehicle?.plate_number ?? null} />
                                                        <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">{vehicle?.client?.name}</span>
                                                    </div>
                                                    <div className="mt-0.5 text-[11px] text-slate-500">
                                                        Keyingi servis: {formatKm(num(reminder.service_log.odometer_reading) + num(reminder.service_log.next_service_km))}
                                                    </div>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">{formatDate(reminder.scheduled_date)}</div>
                                                    {linked ? (
                                                        <Badge tone="sky" className="mt-0.5">
                                                            <Send className="size-3" /> Telegram
                                                        </Badge>
                                                    ) : (
                                                        <Badge tone="red" className="mt-0.5">
                                                            Bot ulanmagan
                                                        </Badge>
                                                    )}
                                                </div>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        <div className="space-y-1.5 border-t border-slate-200 px-5 py-4 dark:border-slate-800">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-500">Botga ulangan mijozlar</span>
                                <span className="font-mono font-bold">
                                    {stats.telegram_linked_clients}/{stats.total_clients} ({linkedPercent}%)
                                </span>
                            </div>
                            <ProgressBar value={linkedPercent} tone={linkedPercent >= 50 ? 'emerald' : 'amber'} />
                        </div>
                    </Card>

                    {lowStockProducts.length > 0 && (
                        <Card>
                            <CardHeader
                                title={
                                    <span className="flex items-center gap-2">
                                        <AlertTriangle className="size-4 text-amber-500" /> Kam qolgan mahsulotlar
                                    </span>
                                }
                                actions={
                                    can('products.manage') && (
                                        <Link href={route('products.index', { stock_status: 'low' })} className="text-xs font-semibold text-amber-600 hover:underline">
                                            Omborga →
                                        </Link>
                                    )
                                }
                            />
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {lowStockProducts.map((product) => (
                                    <li key={product.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-xs">
                                        <Link href={route('products.show', product.id)} className="truncate font-medium hover:underline">
                                            {product.name}
                                        </Link>
                                        <span className={num(product.stock_quantity) <= 0 ? 'font-mono font-bold text-red-600' : 'font-mono font-bold text-amber-600'}>
                                            {formatQty(product.stock_quantity, product.unit)}
                                            <span className="font-normal text-slate-400"> / min {formatNumber(product.min_stock_level as Num, 2)}</span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}

                    <Card padded>
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">Tarif rejasi</span>
                            <Badge tone="violet">{PLAN_LABELS[stats.subscription_plan] ?? stats.subscription_plan}</Badge>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="text-slate-500">Qolgan kunlar</span>
                            <span className="font-mono font-bold">{stats.days_remaining ?? '∞'} kun</span>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="text-slate-500">Mijozlar / avtomobillar</span>
                            <span className="font-mono font-bold">
                                {stats.total_clients} / {stats.total_vehicles}
                            </span>
                        </div>
                        {can('reports.view') && (
                            <Link href={route('reports.index')} className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800">
                                To'liq hisobotlar <ArrowRight className="size-3.5" />
                            </Link>
                        )}
                    </Card>
                </div>
            </div>

            <QuickClientModal open={quickPlate !== null} onClose={() => setQuickPlate(null)} carMakeGroups={carMakeGroups} initialPlate={quickPlate ?? ''} />
        </AppLayout>
    );
}
