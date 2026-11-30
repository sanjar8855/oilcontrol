import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Alert, Button, Card, Field, FormActions, Input, LinkButton, PageHeader, Select, Textarea } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatKm, num } from '@/lib/format';
import type { ServiceLog } from '@/types';

export default function ServiceLogsEdit({ serviceLog, vehicles }: { serviceLog: ServiceLog; vehicles: { id: number; label: string }[] }) {
    const form = useForm({
        vehicle_id: serviceLog.vehicle_id,
        service_date: serviceLog.service_date?.substring(0, 10),
        odometer_reading: String(serviceLog.odometer_reading),
        next_service_km: String(serviceLog.next_service_km),
        service_type: serviceLog.service_type || 'Servis',
        notes: serviceLog.notes ?? '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('service-logs.update', serviceLog.id));
    };

    return (
        <AppLayout title={`Servis #${serviceLog.id} — tahrirlash`}>
            <PageHeader title={`Servis #${serviceLog.id} — tahrirlash`} back={route('service-logs.show', serviceLog.id)} />
            <Alert tone="sky">Mahsulotlar va to'lovlar o'zgarmaydi — faqat probeg, sana va izoh tahrirlanadi. Eslatmalar yangi probeg asosida qayta hisoblanadi.</Alert>
            <form onSubmit={submit}>
                <Card padded className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Avtomobil" error={form.errors.vehicle_id} className="sm:col-span-2">
                            <Select value={form.data.vehicle_id} onChange={(e) => form.setData('vehicle_id', Number(e.target.value))}>
                                {vehicles.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.label}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Sana" error={form.errors.service_date}>
                            <Input type="date" value={form.data.service_date} onChange={(e) => form.setData('service_date', e.target.value)} required />
                        </Field>
                        <Field label="Servis turi" error={form.errors.service_type}>
                            <Input value={form.data.service_type} onChange={(e) => form.setData('service_type', e.target.value)} />
                        </Field>
                        <Field label="Probeg (km)" error={form.errors.odometer_reading}>
                            <Input type="number" min={0} value={form.data.odometer_reading} onChange={(e) => form.setData('odometer_reading', e.target.value)} className="font-mono" />
                        </Field>
                        <Field
                            label="Servis oralig'i (km)"
                            error={form.errors.next_service_km}
                            hint={`Keyingi servis: ${formatKm(num(form.data.odometer_reading) + num(form.data.next_service_km))}`}
                        >
                            <Input type="number" min={1000} max={50000} value={form.data.next_service_km} onChange={(e) => form.setData('next_service_km', e.target.value)} className="font-mono" />
                        </Field>
                        <Field label="Izoh" error={form.errors.notes} className="sm:col-span-2">
                            <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                        </Field>
                    </div>
                    <FormActions>
                        <LinkButton href={route('service-logs.show', serviceLog.id)}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing}>
                            Saqlash
                        </Button>
                    </FormActions>
                </Card>
            </form>
        </AppLayout>
    );
}
