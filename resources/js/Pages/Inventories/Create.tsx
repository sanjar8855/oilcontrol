import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Alert, Button, Card, Field, FormActions, LinkButton, PageHeader, Select, Textarea } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Branch } from '@/types';

export default function InventoriesCreate({ branches }: { branches: Branch[] }) {
    const form = useForm({ branch_id: '', notes: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('inventories.store'));
    };

    return (
        <AppLayout title="Yangi inventarizatsiya">
            <PageHeader title="Yangi inventarizatsiya" back={route('inventories.index')} />
            <Alert tone="sky">Boshlanganda omborda kuzatiladigan barcha mahsulotlarning joriy qoldig'i qayd qilinadi. Keyin har birini sanab, farqni ko'rasiz.</Alert>
            <form onSubmit={submit}>
                <Card padded className="max-w-xl space-y-5">
                    {branches.length > 0 && (
                        <Field label="Filial" error={form.errors.branch_id}>
                            <Select value={form.data.branch_id} onChange={(e) => form.setData('branch_id', e.target.value)}>
                                <option value="">Barcha filiallar</option>
                                {branches.map((branch) => (
                                    <option key={branch.id} value={branch.id}>
                                        {branch.name} {branch.code ? `(${branch.code})` : ''}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    )}
                    <Field label="Izoh" error={form.errors.notes}>
                        <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} placeholder="Masalan: oy oxiri sanog'i" />
                    </Field>
                    <FormActions>
                        <LinkButton href={route('inventories.index')}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing}>
                            Boshlash
                        </Button>
                    </FormActions>
                </Card>
            </form>
        </AppLayout>
    );
}
