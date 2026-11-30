import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, CardHeader, Checkbox, Field, FormActions, Input, LinkButton, Select, Textarea } from '@/Components/ui';
import { PLAN_LABELS } from '@/lib/format';
import type { Workshop } from '@/types';

export default function WorkshopForm({ workshop }: { workshop?: Workshop }) {
    const form = useForm({
        name: workshop?.name ?? '',
        owner_name: workshop?.owner_name ?? '',
        phone: workshop?.phone ?? '',
        email: workshop?.email ?? '',
        address: workshop?.address ?? '',
        subscription_plan: workshop?.subscription_plan ?? 'trial',
        subscription_expires_at: workshop?.subscription_expires_at?.slice(0, 10) ?? '',
        is_active: workshop?.is_active ?? true,
        director_name: workshop?.user?.name ?? '',
        director_phone: workshop?.user?.phone ?? '',
        director_password: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({ ...data, subscription_expires_at: data.subscription_expires_at || null }));
        if (workshop) form.put(route('workshops.update', workshop.id));
        else form.post(route('workshops.store'));
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <Card>
                <CardHeader title="Kompaniya" />
                <div className="grid gap-5 p-5 sm:grid-cols-2">
                    <Field label="Nomi" error={form.errors.name} required>
                        <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus />
                    </Field>
                    <Field label="Egasi (F.I.Sh.)" error={form.errors.owner_name} hint="Bo'sh qolsa — direktor ismi olinadi">
                        <Input value={form.data.owner_name} onChange={(e) => form.setData('owner_name', e.target.value)} />
                    </Field>
                    <Field label="Telefon" error={form.errors.phone} required>
                        <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} required />
                    </Field>
                    <Field label="Email" error={form.errors.email}>
                        <Input type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                    </Field>
                    <Field label="Manzil" error={form.errors.address} className="sm:col-span-2">
                        <Textarea value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} rows={2} />
                    </Field>
                </div>
            </Card>

            <Card>
                <CardHeader title="Tarif" />
                <div className="grid gap-5 p-5 sm:grid-cols-2">
                    <Field label="Tarif rejasi" error={form.errors.subscription_plan}>
                        <Select value={form.data.subscription_plan} onChange={(e) => form.setData('subscription_plan', e.target.value)}>
                            {['trial', 'start', 'pro', 'maxsus'].map((p) => (
                                <option key={p} value={p}>
                                    {PLAN_LABELS[p]}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Obuna tugash sanasi" error={form.errors.subscription_expires_at} hint="Bo'sh qolsa — 30 kunlik bepul sinov beriladi">
                        <Input type="date" value={form.data.subscription_expires_at} onChange={(e) => form.setData('subscription_expires_at', e.target.value)} />
                    </Field>
                    <Checkbox label="Faol" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                </div>
            </Card>

            <Card>
                <CardHeader title="Direktor (kirish ma'lumotlari)" />
                <div className="grid gap-5 p-5 sm:grid-cols-3">
                    <Field label="Ism" error={form.errors.director_name} required>
                        <Input value={form.data.director_name} onChange={(e) => form.setData('director_name', e.target.value)} required />
                    </Field>
                    <Field label="Telefon (login)" error={form.errors.director_phone} required>
                        <Input type="tel" value={form.data.director_phone} onChange={(e) => form.setData('director_phone', e.target.value)} required />
                    </Field>
                    <Field label={workshop ? 'Yangi parol (ixtiyoriy)' : 'Parol'} error={form.errors.director_password} required={!workshop}>
                        <Input type="password" value={form.data.director_password} onChange={(e) => form.setData('director_password', e.target.value)} required={!workshop} autoComplete="new-password" />
                    </Field>
                </div>
            </Card>

            <FormActions>
                <LinkButton href={workshop ? route('workshops.show', workshop.id) : route('workshops.index')}>Bekor qilish</LinkButton>
                <Button type="submit" loading={form.processing}>
                    Saqlash
                </Button>
            </FormActions>
        </form>
    );
}
