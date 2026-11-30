import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, Checkbox, cx, Field, FormActions, Input, LinkButton, Textarea } from '@/Components/ui';
import type { Category } from '@/types';

export default function CategoryForm({ category }: { category?: Category }) {
    const form = useForm({
        name: category?.name ?? '',
        type: (category?.type ?? 'product') as 'product' | 'expense',
        description: category?.description ?? '',
        icon: category?.icon ?? '',
        is_active: category?.is_active ?? true,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (category) form.put(route('categories.update', category.id));
        else form.post(route('categories.store'));
    };

    return (
        <form onSubmit={submit}>
            <Card padded className="max-w-2xl space-y-5">
                <Field label="Nomi" error={form.errors.name} required>
                    <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus />
                </Field>
                <div>
                    <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">Turi</div>
                    <div className="grid grid-cols-2 gap-2">
                        {(
                            [
                                ['product', 'Mahsulot kategoriyasi', 'Moy, filtr, ehtiyot qism…'],
                                ['expense', 'Xarajat kategoriyasi', 'Ijara, elektr, ish haqi…'],
                            ] as const
                        ).map(([value, label, hint]) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => form.setData('type', value)}
                                className={cx('rounded-xl border p-3 text-left', form.data.type === value ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/10' : 'border-slate-200 dark:border-slate-700')}
                            >
                                <div className="text-sm font-bold">{label}</div>
                                <div className="text-xs text-slate-500">{hint}</div>
                            </button>
                        ))}
                    </div>
                </div>
                <Field label="Tavsif" error={form.errors.description}>
                    <Textarea value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} rows={2} />
                </Field>
                <Checkbox label="Faol" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                <FormActions>
                    <LinkButton href={route('categories.index')}>Bekor qilish</LinkButton>
                    <Button type="submit" loading={form.processing}>
                        Saqlash
                    </Button>
                </FormActions>
            </Card>
        </form>
    );
}
