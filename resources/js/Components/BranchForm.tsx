import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, Checkbox, Field, FormActions, Input, LinkButton, Textarea } from '@/Components/ui';
import type { Branch } from '@/types';

export default function BranchForm({ branch }: { branch?: Branch }) {
    const form = useForm({
        name: branch?.name ?? '',
        code: branch?.code ?? '',
        address: branch?.address ?? '',
        phone: branch?.phone ?? '',
        email: branch?.email ?? '',
        is_active: branch?.is_active ?? true,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (branch) form.put(route('branches.update', branch.id));
        else form.post(route('branches.store'));
    };

    return (
        <form onSubmit={submit}>
            <Card padded className="max-w-3xl space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Nomi" error={form.errors.name} required>
                        <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="Chilonzor filiali" required autoFocus />
                    </Field>
                    <Field label="Kod" error={form.errors.code} hint="Qisqa belgi, masalan CH-01">
                        <Input value={form.data.code} onChange={(e) => form.setData('code', e.target.value.toUpperCase())} className="font-mono" />
                    </Field>
                    <Field label="Telefon" error={form.errors.phone}>
                        <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                    </Field>
                    <Field label="Email" error={form.errors.email}>
                        <Input type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                    </Field>
                    <Field label="Manzil" error={form.errors.address} className="sm:col-span-2">
                        <Textarea value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} rows={2} />
                    </Field>
                    <Checkbox label="Faol" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                </div>
                <FormActions>
                    <LinkButton href={route('branches.index')}>Bekor qilish</LinkButton>
                    <Button type="submit" loading={form.processing}>
                        Saqlash
                    </Button>
                </FormActions>
            </Card>
        </form>
    );
}
