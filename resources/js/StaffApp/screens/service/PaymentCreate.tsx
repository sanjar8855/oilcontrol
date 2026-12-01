import { formatMoney, today } from '@/lib/format';
import type { ServiceLog } from '@/types';
import FormScreen from '../FormScreen';
import { PAYMENT_METHODS, vehicleTitle } from '../common';

type Props = { serviceLog: ServiceLog | null; debtLogs: ServiceLog[] };

/** Qarzga to'lov qabul qilish (payments.store). */
export default function PaymentCreate({ serviceLogId }: { serviceLogId?: number }) {
    return (
        <FormScreen<Record<string, unknown>, Props>
            title="To'lov qabul qilish"
            load={route('payments.create')}
            loadParams={serviceLogId ? { service_log_id: serviceLogId } : undefined}
            method="post"
            url={route('payments.store')}
            initial={(p) => ({
                service_log_id: p.serviceLog ? String(p.serviceLog.id) : '',
                amount: p.serviceLog ? String(Number(p.serviceLog.remaining_amount)) : '',
                payment_date: today(),
                payment_method: 'cash',
                notes: '',
            })}
            fields={(p) => [
                {
                    name: 'service_log_id',
                    label: 'Qarzdor servis',
                    type: 'select',
                    required: true,
                    empty: 'Tanlang',
                    options: (p.serviceLog ? [p.serviceLog, ...p.debtLogs.filter((d) => d.id !== p.serviceLog!.id)] : p.debtLogs).map((s) => [
                        s.id,
                        `${vehicleTitle(s.vehicle)} — qarz ${formatMoney(s.remaining_amount)}`,
                    ]),
                },
                { name: 'amount', label: "Summa (so'm)", type: 'number', required: true },
                { name: 'payment_method', label: "To'lov usuli", type: 'select', options: PAYMENT_METHODS },
                { name: 'payment_date', label: 'Sana', type: 'date', required: true },
                { name: 'notes', label: 'Izoh', type: 'textarea' },
            ]}
            payload={(d) => ({ ...d, service_log_id: Number(d.service_log_id), amount: Number(d.amount), currency: 'UZS', notes: d.notes || null })}
        />
    );
}
