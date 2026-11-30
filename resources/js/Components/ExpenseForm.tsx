import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Alert, Button, Card, cx, Field, FormActions, Input, LinkButton, Select, Textarea } from '@/Components/ui';
import { num, today } from '@/lib/format';
import type { Category, Expense } from '@/types';

const METHODS = ['Naqd', 'Click', 'Payme', 'Bank'];

export default function ExpenseForm({ expense, categories }: { expense?: Expense; categories: Category[] }) {
    const form = useForm({
        category: expense?.category ?? '',
        title: expense?.title ?? '',
        description: expense?.description ?? '',
        amount: expense ? String(num(expense.amount)) : '',
        expense_date: expense?.expense_date?.slice(0, 10) ?? today(),
        payment_method: expense?.payment_method ?? 'Naqd',
        receipt_number: expense?.receipt_number ?? '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (expense) form.put(route('expenses.update', expense.id));
        else form.post(route('expenses.store'));
    };

    if (categories.length === 0) {
        return (
            <Alert tone="amber">
                Avval xarajat kategoriyasini yarating.{' '}
                <LinkButton href={route('categories.create')} size="sm" variant="primary" className="ml-2">
                    Kategoriya qo'shish
                </LinkButton>
            </Alert>
        );
    }

    return (
        <form onSubmit={submit}>
            <Card padded className="max-w-3xl space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Nomi" error={form.errors.title} required className="sm:col-span-2">
                        <Input value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="Masalan: Noyabr oyi ijarasi" required autoFocus />
                    </Field>
                    <Field label="Kategoriya" error={form.errors.category} required>
                        <Select value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} required>
                            <option value="">Tanlang</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.name}>
                                    {c.name}
                                    {c.type === 'expense' ? '' : ' (mahsulot)'}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Summa (so'm)" error={form.errors.amount} required>
                        <Input type="number" min={0} value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} className="font-mono font-bold" required />
                    </Field>
                    <Field label="Sana" error={form.errors.expense_date} required>
                        <Input type="date" value={form.data.expense_date} onChange={(e) => form.setData('expense_date', e.target.value)} required />
                    </Field>
                    <Field label="Chek raqami" error={form.errors.receipt_number}>
                        <Input value={form.data.receipt_number} onChange={(e) => form.setData('receipt_number', e.target.value)} />
                    </Field>
                    <div className="sm:col-span-2">
                        <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">To'lov usuli</div>
                        <div className="flex flex-wrap gap-2">
                            {METHODS.map((method) => (
                                <button
                                    key={method}
                                    type="button"
                                    onClick={() => form.setData('payment_method', method)}
                                    className={cx(
                                        'rounded-lg border px-4 py-2 text-sm font-semibold',
                                        form.data.payment_method === method ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/10' : 'border-slate-200 dark:border-slate-700',
                                    )}
                                >
                                    {method}
                                </button>
                            ))}
                        </div>
                    </div>
                    <Field label="Izoh" error={form.errors.description} className="sm:col-span-2">
                        <Textarea value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} rows={2} />
                    </Field>
                </div>
                <FormActions>
                    <LinkButton href={route('expenses.index')}>Bekor qilish</LinkButton>
                    <Button type="submit" loading={form.processing}>
                        Saqlash
                    </Button>
                </FormActions>
            </Card>
        </form>
    );
}
