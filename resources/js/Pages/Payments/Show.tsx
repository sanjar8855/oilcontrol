import { Link } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { Button, Card, confirmDelete, DescriptionList, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, PAYMENT_METHOD_LABELS } from '@/lib/format';
import type { Payment } from '@/types';

export default function PaymentsShow({ payment }: { payment: Payment }) {
    const log = payment.service_log;
    return (
        <AppLayout title={`To'lov #${payment.id}`}>
            <PageHeader
                title={`To'lov #${payment.id}`}
                back={route('payments.index')}
                actions={
                    <Button
                        variant="danger"
                        icon={<Trash2 className="size-4" />}
                        onClick={() => confirmDelete(route('payments.destroy', payment.id), "To'lovni bekor qilmoqchimisiz? Summa yana qarzga qaytadi.")}
                    >
                        Bekor qilish
                    </Button>
                }
            />
            <Card padded className="max-w-xl">
                <DescriptionList
                    items={[
                        ['Summa', <span className="font-mono text-lg font-bold">{formatMoney(payment.amount)}</span>],
                        ['Usul', PAYMENT_METHOD_LABELS[payment.payment_method] ?? payment.payment_method],
                        ['Sana', formatDate(payment.payment_date)],
                        ['Qabul qildi', payment.user?.name ?? '—'],
                        [
                            'Servis',
                            log ? (
                                <Link href={route('service-logs.show', log.id)} className="text-amber-600 hover:underline">
                                    #{log.id} · {log.vehicle?.client?.name} · {log.vehicle?.plate_number}
                                </Link>
                            ) : (
                                '—'
                            ),
                        ],
                        ['Izoh', payment.notes || '—'],
                    ]}
                />
            </Card>
        </AppLayout>
    );
}
