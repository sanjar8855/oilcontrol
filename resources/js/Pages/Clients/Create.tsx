import { useForm } from '@inertiajs/react';
import { normalizePlate } from '@/lib/format';
import { Car } from 'lucide-react';
import type { FormEvent } from 'react';
import { Button, Card, CarMakeSelect, Field, FormActions, Input, LinkButton, PageHeader, Textarea } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { CarMakeGroup } from '@/types';

export default function ClientsCreate({ carMakeGroups }: { carMakeGroups: CarMakeGroup[] }) {
    const form = useForm({ name: '', phone: '', notes: '', plate_number: '', make: '', avg_daily_km: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        // Davlat raqami kiritilgan bo'lsa — mijoz avtomobili bilan birga yaratiladi
        form.post(form.data.plate_number.trim() ? route('clients.store-with-vehicle') : route('clients.store'));
    };

    return (
        <AppLayout title="Yangi mijoz">
            <PageHeader title="Yangi mijoz" description="Mijozni avtomobili bilan birga qo'shsangiz, darhol savdo qilish mumkin" back={route('clients.index')} />

            <form onSubmit={submit}>
                <Card padded className="space-y-6">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Mijoz ismi" error={form.errors.name} required>
                            <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} autoFocus required />
                        </Field>
                        <Field label="Telefon raqami" error={form.errors.phone} required>
                            <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} placeholder="+998 90 123 45 67" required />
                        </Field>
                        <Field label="Izoh" error={form.errors.notes} className="sm:col-span-2">
                            <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} placeholder="Masalan: taksi haydovchisi, doimiy mijoz" />
                        </Field>
                    </div>

                    <div className="rounded-xl border border-dashed border-slate-300 p-5 dark:border-slate-700">
                        <div className="mb-4 flex items-center gap-2 text-sm font-bold">
                            <Car className="size-4 text-amber-500" /> Avtomobil (ixtiyoriy)
                        </div>
                        <div className="grid gap-5 sm:grid-cols-3">
                            <Field label="Davlat raqami" error={form.errors.plate_number}>
                                <Input
                                    value={form.data.plate_number}
                                    onChange={(e) => form.setData('plate_number', normalizePlate(e.target.value))}
                                    placeholder="01A777AA"
                                    className="font-mono font-bold"
                                />
                            </Field>
                            <Field label="Mashina turi" error={form.errors.make}>
                                <CarMakeSelect groups={carMakeGroups} value={form.data.make} onChange={(value) => form.setData('make', value)} />
                            </Field>
                            <Field label="Kunlik yurish (km)" error={form.errors.avg_daily_km}>
                                <Input type="number" min={0} value={form.data.avg_daily_km} onChange={(e) => form.setData('avg_daily_km', e.target.value)} placeholder="40" />
                            </Field>
                        </div>
                    </div>

                    <FormActions>
                        <LinkButton href={route('clients.index')}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing}>
                            Saqlash
                        </Button>
                    </FormActions>
                </Card>
            </form>
        </AppLayout>
    );
}
