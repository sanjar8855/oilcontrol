import { Link } from '@inertiajs/react';
import { BellRing, CreditCard, Pencil, Printer, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, confirmDelete, DescriptionList, LinkButton, PageHeader, Table, Td, Th } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatDateTime, formatKm, formatMoney, formatQty, num, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from '@/lib/format';
import { useCan } from '@/lib/permissions';
import type { ServiceLog } from '@/types';

const STATUS_TONE = { paid: 'emerald', partial: 'amber', unpaid: 'red' } as const;
const REMINDER_TONE = { pending: 'sky', sent: 'emerald', failed: 'red' } as const;
const REMINDER_LABEL = { pending: 'Navbatda', sent: 'Yuborildi', failed: 'Xato' } as const;

export default function ServiceLogsShow({ serviceLog }: { serviceLog: ServiceLog }) {
    const can = useCan();
    const vehicle = serviceLog.vehicle!;
    const products = serviceLog.products ?? [];
    const manual = serviceLog.manual_items ?? [];
    const productsTotal = products.reduce((sum, p) => sum + num(p.pivot.total_price), 0);
    const manualTotal = manual.reduce((sum, item) => sum + num(item.total_price), 0);
    const subtotal = productsTotal + manualTotal + num(serviceLog.labor_cost);
    const discount = subtotal - num(serviceLog.total_amount);
    const hasDebt = num(serviceLog.remaining_amount) > 0;

    return (
        <AppLayout title={`Servis #${serviceLog.id}`}>
            <PageHeader
                title={`Servis #${serviceLog.id} — ${formatDate(serviceLog.service_date)}`}
                description={serviceLog.service_type}
                back={route('vehicles.show', vehicle.id)}
                actions={
                    <>
                        <Button variant="secondary" icon={<Printer className="size-4" />} onClick={() => window.print()}>
                            Chop etish
                        </Button>
                        <LinkButton href={route('service-logs.edit', serviceLog.id)} icon={<Pencil className="size-4" />}>
                            Tahrirlash
                        </LinkButton>
                        {hasDebt && can('payments.manage') && (
                            <LinkButton href={route('payments.create', { service_log_id: serviceLog.id })} variant="primary" icon={<CreditCard className="size-4" />}>
                                To'lov qabul qilish
                            </LinkButton>
                        )}
                    </>
                }
            />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader title="Chek" description="Ishlatilgan mahsulotlar va xizmatlar" />
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Nomi</Th>
                                    <Th align="right">Miqdor</Th>
                                    <Th align="right">Narx</Th>
                                    <Th align="right">Jami</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr key={`p${product.id}`}>
                                        <Td>
                                            <Link href={route('products.show', product.id)} className="font-medium hover:text-amber-600">
                                                {product.name}
                                            </Link>
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatQty(product.pivot.quantity, product.unit)}
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatMoney(product.pivot.unit_price)}
                                        </Td>
                                        <Td align="right" className="font-mono font-semibold">
                                            {formatMoney(product.pivot.total_price)}
                                        </Td>
                                    </tr>
                                ))}
                                {manual.map((item, i) => (
                                    <tr key={`m${i}`}>
                                        <Td>
                                            {item.name} <Badge className="ml-1">Qo'lda</Badge>
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatQty(item.quantity)}
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatMoney(item.unit_price)}
                                        </Td>
                                        <Td align="right" className="font-mono font-semibold">
                                            {formatMoney(item.total_price)}
                                        </Td>
                                    </tr>
                                ))}
                                {num(serviceLog.labor_cost) > 0 && (
                                    <tr>
                                        <Td>Usta ish haqi</Td>
                                        <Td />
                                        <Td />
                                        <Td align="right" className="font-mono font-semibold">
                                            {formatMoney(serviceLog.labor_cost)}
                                        </Td>
                                    </tr>
                                )}
                                {discount > 0.009 && (
                                    <tr>
                                        <Td className="text-emerald-600">Chegirma</Td>
                                        <Td />
                                        <Td />
                                        <Td align="right" className="font-mono font-semibold text-emerald-600">
                                            −{formatMoney(discount)}
                                        </Td>
                                    </tr>
                                )}
                            </tbody>
                            <tfoot>
                                <tr className="bg-slate-50 dark:bg-slate-950">
                                    <td colSpan={3} className="px-4 py-3 text-right text-sm font-bold">
                                        Jami
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono text-base font-bold">{formatMoney(serviceLog.total_amount)}</td>
                                </tr>
                            </tfoot>
                        </Table>
                    </Card>

                    <Card>
                        <CardHeader title="To'lovlar" />
                        {(serviceLog.payments ?? []).length === 0 ? (
                            <p className="px-5 py-6 text-center text-sm text-slate-500">To'lov qilinmagan</p>
                        ) : (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {serviceLog.payments!.map((payment) => (
                                    <li key={payment.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                                        <div>
                                            <Badge tone="emerald">{PAYMENT_METHOD_LABELS[payment.payment_method] ?? payment.payment_method}</Badge>
                                            <span className="ml-2 text-xs text-slate-500">{formatDate(payment.payment_date)}</span>
                                            {payment.notes && <div className="mt-0.5 text-xs text-slate-500">{payment.notes}</div>}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold">{formatMoney(payment.amount)}</span>
                                            {can('payments.manage') && (
                                                <button
                                                    type="button"
                                                    title="To'lovni bekor qilish"
                                                    onClick={() => confirmDelete(route('payments.destroy', payment.id), "Bu to'lovni bekor qilmoqchimisiz? Summa qarzga qaytadi.")}
                                                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Avtomobil va mijoz" />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    [
                                        'Avtomobil',
                                        <Link href={route('vehicles.show', vehicle.id)} className="inline-flex items-center gap-2 hover:text-amber-600">
                                            <PlateBadge plate={vehicle.plate_number} /> {vehicle.make} {vehicle.model}
                                        </Link>,
                                    ],
                                    [
                                        'Mijoz',
                                        vehicle.client && (
                                            <Link href={route('clients.show', vehicle.client.id)} className="hover:text-amber-600">
                                                {vehicle.client.name}
                                            </Link>
                                        ),
                                    ],
                                    ['Probeg', <span className="font-mono">{formatKm(serviceLog.odometer_reading)}</span>],
                                    [
                                        'Keyingi servis',
                                        <span className="font-mono font-bold text-amber-600">{formatKm(serviceLog.odometer_reading + serviceLog.next_service_km)}</span>,
                                    ],
                                ]}
                            />
                        </div>
                    </Card>

                    <Card>
                        <CardHeader title="To'lov holati" actions={<Badge tone={STATUS_TONE[serviceLog.payment_status]}>{PAYMENT_STATUS_LABELS[serviceLog.payment_status]}</Badge>} />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    ['Jami', <span className="font-mono">{formatMoney(serviceLog.total_amount)}</span>],
                                    ["To'langan", <span className="font-mono text-emerald-600">{formatMoney(serviceLog.paid_amount)}</span>],
                                    ['Qoldiq (qarz)', <span className={hasDebt ? 'font-mono text-red-600' : 'font-mono'}>{formatMoney(serviceLog.remaining_amount)}</span>],
                                    ['Nasiya muddati', formatDate(serviceLog.due_date)],
                                ]}
                            />
                        </div>
                    </Card>

                    {(serviceLog.reminders ?? []).length > 0 && (
                        <Card>
                            <CardHeader
                                title={
                                    <span className="flex items-center gap-2">
                                        <BellRing className="size-4 text-amber-500" /> Eslatmalar
                                    </span>
                                }
                            />
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {serviceLog.reminders!.map((reminder) => (
                                    <li key={reminder.id} className="flex items-center justify-between px-5 py-2.5 text-xs">
                                        <span className="font-mono font-semibold">{formatDate(reminder.scheduled_date)}</span>
                                        <span className="flex items-center gap-2">
                                            {reminder.sent_at && <span className="text-slate-400">{formatDateTime(reminder.sent_at)}</span>}
                                            <Badge tone={REMINDER_TONE[reminder.status]}>{REMINDER_LABEL[reminder.status]}</Badge>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}

                    {serviceLog.notes && (
                        <Card padded>
                            <div className="text-xs font-semibold text-slate-500">Izoh</div>
                            <p className="mt-1 text-sm">{serviceLog.notes}</p>
                        </Card>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
