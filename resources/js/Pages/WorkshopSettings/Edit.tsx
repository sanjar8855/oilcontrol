import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, Field, FormActions, Input, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

export default function WorkshopSettingsEdit({ settings }: { settings: { cashback_percent: number } }) {
    const form = useForm({ cashback_percent: String(settings.cashback_percent) });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('workshop-settings.update'));
    };

    return (
        <AppLayout title="Kompaniya sozlamalari">
            <PageHeader title="Kompaniya sozlamalari" />
            <form onSubmit={submit}>
                <Card padded className="max-w-xl space-y-5">
                    <Field
                        label="Cashback foizi (%)"
                        error={form.errors.cashback_percent}
                        hint="Mijoz pul bilan to'lagan har bir summadan shuncha foiz cashback yig'iladi. 0 — cashback o'chirilgan."
                        required
                    >
                        <Input inputMode="decimal" value={form.data.cashback_percent} onChange={(e) => form.setData('cashback_percent', e.target.value.replace(',', '.'))} />
                    </Field>
                    <FormActions>
                        <Button type="submit" loading={form.processing}>
                            Saqlash
                        </Button>
                    </FormActions>
                </Card>
            </form>
        </AppLayout>
    );
}
