import { Link } from '@inertiajs/react';
import { Eye, Plus, Trash2, Wrench } from 'lucide-react';
import { Badge, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, Tr } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatKm, formatMoney, num, PAYMENT_STATUS_LABELS } from '@/lib/format';
import type { Paginated, ServiceLog } from '@/types';

const STATUS_TONE = { paid: 'emerald', partial: 'amber', unpaid: 'red' } as const;

export default function ServiceLogsIndex({ serviceLogs }: { serviceLogs: Paginated<ServiceLog> }) {
    return (
        <AppLayout title="Servis yozuvlari">
            <PageHeader
                title="Servis yozuvlari"
                description="Har bir tashrif: probeg, ishlatilgan mahsulotlar, summa va to'lov holati"
                actions={
                    <LinkButton href={route('service-logs.create')} variant="primary" icon={<Plus className="size-4" />}>
                        Yangi servis
                    </LinkButton>
                }
            />

            <Card className="overflow-hidden">
                {serviceLogs.data.length === 0 ? (
                    <EmptyState
                        icon={<Wrench className="size-6" />}
                        title="Hali servis yozuvlari yo'q"
                        action={
                            <LinkButton href={route('service-logs.create')} variant="primary" icon={<Plus className="size-4" />}>
                                Birinchi servisni kiritish
                            </LinkButton>
                        }
                    />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Sana</Th>
                                <Th>Avtomobil</Th>
                                <Th>Servis turi</Th>
                                <Th align="right">Probeg → keyingi</Th>
                                <Th align="right">Summa</Th>
                                <Th align="center">To'lov</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {serviceLogs.data.map((log) => (
                                <Tr key={log.id}>
                                    <Td className="whitespace-nowrap">
                                        <Link href={route('service-logs.show', log.id)} className="font-semibold hover:text-amber-600">
                                            {formatDate(log.service_date)}
                                        </Link>
                                        <div className="font-mono text-[11px] text-slate-400">#{log.id}</div>
                                    </Td>
                                    <Td>
                                        {log.vehicle && (
                                            <Link href={route('vehicles.show', log.vehicle.id)} className="flex items-center gap-2">
                                                <PlateBadge plate={log.vehicle.plate_number} />
                                                <span>
                                                    <span className="block text-xs font-semibold text-slate-900 dark:text-white">
                                                        {log.vehicle.make} {log.vehicle.model}
                                                    </span>
                                                    <span className="block text-[11px] text-slate-500">{log.vehicle.client?.name}</span>
                                                </span>
                                            </Link>
                                        )}
                                    </Td>
                                    <Td>
                                        <Badge>{log.service_type}</Badge>
                                    </Td>
                                    <Td align="right" className="font-mono text-xs whitespace-nowrap">
                                        {formatKm(log.odometer_reading)}
                                        <span className="text-amber-600"> → {formatKm(log.odometer_reading + log.next_service_km)}</span>
                                    </Td>
                                    <Td align="right" className="font-mono whitespace-nowrap">
                                        <div className="font-bold text-slate-900 dark:text-white">{formatMoney(log.total_amount)}</div>
                                        {num(log.remaining_amount) > 0 && <div className="text-[11px] font-semibold text-red-600">qarz {formatMoney(log.remaining_amount)}</div>}
                                    </Td>
                                    <Td align="center">
                                        <Badge tone={STATUS_TONE[log.payment_status] ?? 'slate'}>{PAYMENT_STATUS_LABELS[log.payment_status]}</Badge>
                                    </Td>
                                    <Td align="right">
                                        <div className="flex justify-end gap-1">
                                            <LinkButton href={route('service-logs.show', log.id)} variant="ghost" size="sm" title="Ko'rish" icon={<Eye className="size-4" />} />
                                            <button
                                                type="button"
                                                title="O'chirish"
                                                onClick={() => confirmDelete(route('service-logs.destroy', log.id), "Bu servis yozuvini o'chirmoqchimisiz?")}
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
                <Pagination links={serviceLogs.links} />
            </Card>
        </AppLayout>
    );
}
