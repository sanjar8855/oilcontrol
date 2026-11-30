import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, Field, FormActions, Input, LinkButton, PageHeader, Textarea } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Client } from '@/types';

export default function ClientsEdit({ client }: { client: Client }) {
    const form = useForm({
        name: client.name,
        phone: client.phone,
        telegram_id: client.telegram_id ?? '',
        email: client.email ?? '',
        notes: client.notes ?? '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('clients.update', client.id));
    };

    return (
        <AppLayout title={`${client.name} — tahrirlash`}>
            <PageHeader title={`${client.name} — tahrirlash`} back={route('clients.show', client.id)} />
            <form onSubmit={submit}>
                <Card padded className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Ism" error={form.errors.name} required>
                            <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                        </Field>
                        <Field label="Telefon" error={form.errors.phone} required>
                            <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} required />
                        </Field>
                        <Field label="Email" error={form.errors.email}>
                            <Input type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                        </Field>
                        <Field label="Telegram ID" error={form.errors.telegram_id} hint="Odatda mijoz botga /start bosganda avtomatik yoziladi">
                            <Input value={form.data.telegram_id} onChange={(e) => form.setData('telegram_id', e.target.value)} className="font-mono" />
                        </Field>
                        <Field label="Izoh" error={form.errors.notes} className="sm:col-span-2">
                            <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                        </Field>
                    </div>
                    <FormActions>
                        <LinkButton href={route('clients.show', client.id)}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing}>
                            Saqlash
                        </Button>
                    </FormActions>
                </Card>
            </form>
        </AppLayout>
    );
}
