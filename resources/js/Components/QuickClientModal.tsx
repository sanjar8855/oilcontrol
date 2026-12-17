import { useForm } from '@inertiajs/react';
import { normalizePlate } from '@/lib/format';
import { useEffect, type FormEvent } from 'react';
import { Button, CarMakeSelect, Field, Input, Modal } from '@/Components/ui';
import type { CarMakeGroup } from '@/types';

/** Mijoz + avtomobilni bitta formada qo'shish (clients.store-with-vehicle). */
export default function QuickClientModal({
    open,
    onClose,
    carMakeGroups,
    initialPlate = '',
}: {
    open: boolean;
    onClose: () => void;
    carMakeGroups: CarMakeGroup[];
    initialPlate?: string;
}) {
    const form = useForm({ name: '', phone: '', plate_number: initialPlate, make: '', avg_daily_km: '' });

    useEffect(() => {
        if (open) form.setData('plate_number', normalizePlate(initialPlate));
    }, [open, initialPlate]);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('clients.store-with-vehicle'), {
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Yangi mijoz va avtomobil"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Bekor qilish
                    </Button>
                    <Button type="submit" form="quick-client-form" loading={form.processing}>
                        Saqlash
                    </Button>
                </>
            }
        >
            <form id="quick-client-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                <Field label="Davlat raqami" error={form.errors.plate_number} required className="sm:col-span-2">
                    <Input
                        value={form.data.plate_number}
                        onChange={(e) => form.setData('plate_number', normalizePlate(e.target.value))}
                        placeholder="01A777AA"
                        className="font-mono font-bold tracking-wide"
                        required
                    />
                </Field>
                <Field label="Mijoz ismi" error={form.errors.name} required>
                    <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus />
                </Field>
                <Field label="Telefon" error={form.errors.phone} required>
                    <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} placeholder="+998 90 123 45 67" required />
                </Field>
                <Field label="Mashina turi" error={form.errors.make}>
                    <CarMakeSelect groups={carMakeGroups} value={form.data.make} onChange={(value) => form.setData('make', value)} />
                </Field>
                <Field label="Kuniga taxminan necha km yuradi" error={form.errors.avg_daily_km} hint="Keyingi servis sanasini taxmin qilish uchun">
                    <Input type="number" min={0} value={form.data.avg_daily_km} onChange={(e) => form.setData('avg_daily_km', e.target.value)} placeholder="40" />
                </Field>
            </form>
        </Modal>
    );
}
