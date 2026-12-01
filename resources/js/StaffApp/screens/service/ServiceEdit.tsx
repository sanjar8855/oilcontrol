import type { ServiceLog } from '@/types';
import { str } from '../../form';
import FormScreen from '../FormScreen';

type Props = { serviceLog: ServiceLog; vehicles: { id: number; label: string }[] };

export default function ServiceEdit({ id }: { id: number }) {
    return (
        <FormScreen<Record<string, unknown>, Props>
            title="Servisni tahrirlash"
            load={route('service-logs.edit', id)}
            method="put"
            url={route('service-logs.update', id)}
            initial={({ serviceLog: s }) => ({
                vehicle_id: str(s.vehicle_id),
                service_date: s.service_date.slice(0, 10),
                odometer_reading: str(s.odometer_reading),
                next_service_km: str(s.next_service_km),
                avg_monthly_km: str(s.avg_monthly_km),
                service_type: s.service_type,
                cost: str(s.cost),
                notes: str(s.notes),
            })}
            fields={(p) => [
                { name: 'vehicle_id', label: 'Mashina', type: 'select', required: true, options: p.vehicles.map((v) => [v.id, v.label]) },
                { name: 'service_date', label: 'Sana', type: 'date', required: true },
                { name: 'service_type', label: 'Xizmat turi', required: true },
                { name: 'odometer_reading', label: 'Probeg (km)', type: 'number', required: true },
                { name: 'next_service_km', label: 'Keyingi servisgacha (km)', type: 'number', required: true, hint: '1 000 — 50 000' },
                { name: 'avg_monthly_km', label: "Oyiga o'rtacha (km)", type: 'number' },
                { name: 'notes', label: 'Izoh', type: 'textarea' },
            ]}
            payload={(d) => ({
                ...d,
                vehicle_id: Number(d.vehicle_id),
                odometer_reading: Number(d.odometer_reading),
                next_service_km: Number(d.next_service_km),
                avg_monthly_km: d.avg_monthly_km === '' ? null : Number(d.avg_monthly_km),
                cost: d.cost === '' ? null : Number(d.cost),
                notes: d.notes || null,
            })}
        />
    );
}
