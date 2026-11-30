import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, CarMakeSelect, Field, FormActions, Input, LinkButton, Select } from '@/Components/ui';
import type { CarMakeGroup, Vehicle } from '@/types';

/** Avtomobil qo'shish/tahrirlash uchun umumiy forma. */
export default function VehicleForm({
    vehicle,
    clients,
    carMakeGroups,
    selectedClientId,
    cancelHref,
}: {
    vehicle?: Vehicle;
    clients: { id: number; name: string }[];
    carMakeGroups: CarMakeGroup[];
    selectedClientId?: string | number | null;
    cancelHref: string;
}) {
    const form = useForm({
        client_id: vehicle?.client_id ?? selectedClientId ?? '',
        make: vehicle?.make ?? '',
        model: vehicle?.model ?? '',
        year: vehicle?.year ? String(vehicle.year) : '',
        plate_number: vehicle?.plate_number ?? '',
        vin: vehicle?.vin ?? '',
        avg_daily_km: vehicle?.avg_monthly_km ? String(Math.round(vehicle.avg_monthly_km / 30)) : '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (vehicle) form.put(route('vehicles.update', vehicle.id));
        else form.post(route('vehicles.store'));
    };

    return (
        <form onSubmit={submit}>
            <Card padded className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Mijoz" error={form.errors.client_id} required className="sm:col-span-2">
                        <Select value={form.data.client_id} onChange={(e) => form.setData('client_id', e.target.value)} required>
                            <option value="">Mijozni tanlang</option>
                            {clients.map((client) => (
                                <option key={client.id} value={client.id}>
                                    {client.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Davlat raqami" error={form.errors.plate_number} required>
                        <Input
                            value={form.data.plate_number}
                            onChange={(e) => form.setData('plate_number', e.target.value.toUpperCase())}
                            placeholder="01 A 777 AA"
                            className="font-mono font-bold"
                            required
                        />
                    </Field>
                    <Field label="Mashina turi (marka)" error={form.errors.make} required>
                        <CarMakeSelect groups={carMakeGroups} value={form.data.make} onChange={(value) => form.setData('make', value)} />
                    </Field>
                    <Field label="Model / modifikatsiya" error={form.errors.model}>
                        <Input value={form.data.model} onChange={(e) => form.setData('model', e.target.value)} placeholder="1.5 AT" />
                    </Field>
                    <Field label="Yil" error={form.errors.year}>
                        <Input type="number" min={1950} max={new Date().getFullYear() + 1} value={form.data.year} onChange={(e) => form.setData('year', e.target.value)} />
                    </Field>
                    <Field label="VIN" error={form.errors.vin}>
                        <Input value={form.data.vin} onChange={(e) => form.setData('vin', e.target.value.toUpperCase())} className="font-mono" />
                    </Field>
                    <Field label="Kunlik yurish (km)" error={form.errors.avg_daily_km} hint="Keyingi servis sanasini taxmin qilish uchun">
                        <Input type="number" min={0} value={form.data.avg_daily_km} onChange={(e) => form.setData('avg_daily_km', e.target.value)} />
                    </Field>
                </div>
                <FormActions>
                    <LinkButton href={cancelHref}>Bekor qilish</LinkButton>
                    <Button type="submit" loading={form.processing}>
                        Saqlash
                    </Button>
                </FormActions>
            </Card>
        </form>
    );
}
