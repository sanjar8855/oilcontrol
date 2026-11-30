import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, Checkbox, Field, FormActions, Input, LinkButton, Textarea } from '@/Components/ui';
import type { Supplier } from '@/types';

export default function SupplierForm({ supplier }: { supplier?: Supplier }) {
    const form = useForm({
        name: supplier?.name ?? '',
        phone: supplier?.phone ?? '',
        contact_person: supplier?.contact_person ?? '',
        address: supplier?.address ?? '',
        notes: supplier?.notes ?? '',
        is_active: supplier?.is_active ?? true,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (supplier) form.put(route('suppliers.update', supplier.id));
        else form.post(route('suppliers.store'));
    };

    return (
        <form onSubmit={submit}>
            <Card padded className="max-w-3xl space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Nomi" error={form.errors.name} required className="sm:col-span-2">
                        <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="Masalan: Shell rasmiy diler" required autoFocus />
                    </Field>
                    <Field label="Telefon" error={form.errors.phone}>
                        <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                    </Field>
                    <Field label="Mas'ul shaxs" error={form.errors.contact_person}>
                        <Input value={form.data.contact_person} onChange={(e) => form.setData('contact_person', e.target.value)} />
                    </Field>
                    <Field label="Manzil" error={form.errors.address} className="sm:col-span-2">
                        <Input value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} />
                    </Field>
                    <Field label="Izoh" error={form.errors.notes} className="sm:col-span-2">
                        <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                    </Field>
                    <Checkbox label="Faol" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                </div>
                <FormActions>
                    <LinkButton href={supplier ? route('suppliers.show', supplier.id) : route('suppliers.index')}>Bekor qilish</LinkButton>
                    <Button type="submit" loading={form.processing}>
                        Saqlash
                    </Button>
                </FormActions>
            </Card>
        </form>
    );
}
