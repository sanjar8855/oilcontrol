import { Link } from '@inertiajs/react';
import { Gauge, History, Pencil, ShoppingCart, User, X } from 'lucide-react';
import { useState } from 'react';
import ServicePos, { type CarModelInfo, type PosProduct } from '@/Components/ServicePos';
import { Badge, Button, Card, CardHeader, DescriptionList, EmptyState, LinkButton, PageHeader } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatKm, formatMoney, formatNumber, formatQty, num, PAYMENT_STATUS_LABELS } from '@/lib/format';
import type { Vehicle } from '@/types';

const STATUS_TONE = { paid: 'emerald', partial: 'amber', unpaid: 'red' } as const;

export default function VehiclesShow({ vehicle, products, carModelInfo }: { vehicle: Vehicle; products: PosProduct[]; carModelInfo: CarModelInfo | null }) {
    const [saleOpen, setSaleOpen] = useState(() => new URLSearchParams(window.location.search).has('sale'));
    const logs = vehicle.service_logs ?? [];
    const last = logs[0];
    const totalDebt = logs.reduce((sum, log) => sum + num(log.remaining_amount), 0);
    const suggestedOdometer = last ? last.odometer_reading + last.next_service_km : null;
    const title = `${vehicle.make} ${vehicle.model ?? ''}`.trim();

    return (
        <AppLayout title={`${vehicle.plate_number ?? ''} ${title}`}>
            <PageHeader
                title={
                    <span className="flex flex-wrap items-center gap-3">
                        <PlateBadge plate={vehicle.plate_number} large />
                        {title}
                        {totalDebt > 0 && <Badge tone="red">Qarz: {formatMoney(totalDebt)}</Badge>}
                    </span>
                }
                back={route('vehicles.index')}
                actions={
                    <>
                        <LinkButton href={route('vehicles.edit', vehicle.id)} icon={<Pencil className="size-4" />}>
                            Tahrirlash
                        </LinkButton>
                        <Button
                            variant={saleOpen ? 'secondary' : 'primary'}
                            icon={saleOpen ? <X className="size-4" /> : <ShoppingCart className="size-4" />}
                            onClick={() => setSaleOpen((open) => !open)}
                        >
                            {saleOpen ? 'Yopish' : 'Savdo qilish'}
                        </Button>
                    </>
                }
            />

            {saleOpen && (
                <ServicePos
                    vehicleId={vehicle.id}
                    products={products}
                    carModelInfo={carModelInfo}
                    suggestedOdometer={suggestedOdometer}
                    avgMonthlyKm={vehicle.avg_monthly_km}
                    onCancel={() => setSaleOpen(false)}
                />
            )}

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Avtomobil" />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    [
                                        <span className="flex items-center gap-1.5">
                                            <User className="size-3.5" /> Egasi
                                        </span>,
                                        vehicle.client ? (
                                            <Link href={route('clients.show', vehicle.client.id)} className="text-amber-600 hover:underline">
                                                {vehicle.client.name}
                                            </Link>
                                        ) : (
                                            '—'
                                        ),
                                    ],
                                    ['Telefon', <span className="font-mono">{vehicle.client?.phone}</span>],
                                    ['Marka', vehicle.make],
                                    ['Model', vehicle.model || '—'],
                                    ['Yil', vehicle.year ?? '—'],
                                    ['VIN', <span className="font-mono text-xs">{vehicle.vin || '—'}</span>],
                                    ['Kunlik yurish', vehicle.avg_monthly_km ? `~${formatNumber(vehicle.avg_monthly_km / 30)} km` : '—'],
                                ]}
                            />
                        </div>
                    </Card>

                    <Card padded className="space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold">
                            <Gauge className="size-4 text-amber-500" /> Keyingi servis
                        </div>
                        {last ? (
                            <>
                                <div className="font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">{formatKm(suggestedOdometer)}</div>
                                <p className="text-xs text-slate-500">
                                    Oxirgi servis {formatDate(last.service_date)} da, {formatKm(last.odometer_reading)} da qilingan (oraliq {formatKm(last.next_service_km)}).
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-slate-500">Hali servis qilinmagan.</p>
                        )}
                    </Card>
                </div>

                <Card className="lg:col-span-2">
                    <CardHeader
                        title={
                            <span className="flex items-center gap-2">
                                <History className="size-4" /> Servis tarixi ({logs.length})
                            </span>
                        }
                    />
                    {logs.length === 0 ? (
                        <EmptyState
                            title="Servis tarixi bo'sh"
                            description="«Savdo qilish» tugmasi orqali birinchi servisni kiriting."
                            action={
                                !saleOpen && (
                                    <Button icon={<ShoppingCart className="size-4" />} onClick={() => setSaleOpen(true)}>
                                        Savdo qilish
                                    </Button>
                                )
                            }
                        />
                    ) : (
                        <ol className="divide-y divide-slate-100 dark:divide-slate-800">
                            {logs.map((log) => (
                                <li key={log.id}>
                                    <Link href={route('service-logs.show', log.id)} className="block px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-semibold text-slate-900 dark:text-white">{formatDate(log.service_date)}</span>
                                                    <Badge>{log.service_type}</Badge>
                                                    <Badge tone={STATUS_TONE[log.payment_status] ?? 'slate'}>{PAYMENT_STATUS_LABELS[log.payment_status]}</Badge>
                                                </div>
                                                <div className="mt-1 text-xs text-slate-500">
                                                    Probeg: <span className="font-mono">{formatKm(log.odometer_reading)}</span> → keyingi:{' '}
                                                    <span className="font-mono">{formatKm(log.odometer_reading + log.next_service_km)}</span>
                                                </div>
                                                {(log.products?.length ?? 0) > 0 && (
                                                    <div className="mt-2 flex flex-wrap gap-1">
                                                        {log.products!.map((product) => (
                                                            <Badge key={product.id} tone="slate">
                                                                {product.name} × {formatQty(product.pivot.quantity, product.unit)}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                )}
                                                {log.notes && <p className="mt-1.5 text-xs text-slate-600 italic dark:text-slate-400">{log.notes}</p>}
                                            </div>
                                            <div className="text-right">
                                                <div className="font-mono font-bold">{formatMoney(log.total_amount)}</div>
                                                {num(log.remaining_amount) > 0 && <div className="text-xs font-semibold text-red-600">Qarz: {formatMoney(log.remaining_amount)}</div>}
                                            </div>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ol>
                    )}
                </Card>
            </div>
        </AppLayout>
    );
}
