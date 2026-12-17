import { useForm } from '@inertiajs/react';
import { normalizePlate } from '@/lib/format';
import type { FormEvent } from 'react';
import { Button, Field, Input, Select } from '@/Components/ui';
import OnboardingLayout from '@/Layouts/OnboardingLayout';

const CAR_MODELS = ['Gentra', 'Cobalt', 'Tracker'];

/** 2-qadam: birinchi mijoz va uning avtomobili. */
export default function OnboardingVehicle() {
    const form = useForm({ name: '', phone: '', plate_number: '', make: 'Cobalt' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('onboarding.vehicle.store'));
    };

    return (
        <OnboardingLayout step={2} title="Birinchi mijoz va avtomobil" description="Haqiqiy mijozingiz yoki o'zingizning mashinangizni kiriting.">
            <form onSubmit={submit} className="space-y-4">
                <Field label="Mijoz ismi" error={form.errors.name} required>
                    <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus />
                </Field>
                <Field label="Telefon" error={form.errors.phone} required>
                    <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} placeholder="+998 90 123 45 67" required />
                </Field>
                <Field label="Davlat raqami" error={form.errors.plate_number} required>
                    <Input value={form.data.plate_number} onChange={(e) => form.setData('plate_number', normalizePlate(e.target.value))} placeholder="01A777AA" className="font-mono font-bold" required />
                </Field>
                <Field label="Mashina modeli" error={form.errors.make}>
                    <Select value={form.data.make} onChange={(e) => form.setData('make', e.target.value)}>
                        {CAR_MODELS.map((m) => (
                            <option key={m}>{m}</option>
                        ))}
                    </Select>
                </Field>
                <Button type="submit" className="w-full" loading={form.processing}>
                    Davom etish →
                </Button>
            </form>
        </OnboardingLayout>
    );
}
