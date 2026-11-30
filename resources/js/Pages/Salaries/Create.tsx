import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, Field, FormActions, Input, LinkButton, PageHeader, Select, Textarea } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney, num, PAYMENT_METHOD_LABELS, today } from '@/lib/format';
import type { Branch, Num } from '@/types';

interface Employee {
    id: number;
    name: string;
    position: string | null;
    salary: Num | null;
    branch?: Pick<Branch, 'id' | 'name'> | null;
}

export default function SalariesCreate({ employees, selectedUserId, defaultMonth }: { employees: Employee[]; selectedUserId: string | null; defaultMonth: string }) {
    const form = useForm({
        user_id: selectedUserId ?? '',
        amount: '',
        month: defaultMonth,
        payment_date: today(),
        payment_method: 'cash',
        bonus: '',
        deduction: '',
        notes: '',
    });

    const employee = employees.find((e) => String(e.id) === String(form.data.user_id));

    const totalPay = num(form.data.amount) + num(form.data.bonus) - num(form.data.deduction);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('salaries.store'));
    };

    return (
        <AppLayout title="Maosh to'lash">
            <PageHeader title="Maosh to'lash" back={route('salaries.index')} />
            <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
                <Card padded className="space-y-5 lg:col-span-2">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Xodim" error={form.errors.user_id} required className="sm:col-span-2">
                            <Select
                                value={form.data.user_id}
                                onChange={(e) => {
                                    const next = employees.find((emp) => String(emp.id) === e.target.value);
                                    form.setData((data) => ({ ...data, user_id: e.target.value, amount: next?.salary ? String(num(next.salary)) : '' }));
                                }}
                                required
                            >
                                <option value="">Tanlang</option>
                                {employees.map((emp) => (
                                    <option key={emp.id} value={emp.id}>
                                        {emp.name}
                                        {emp.position ? ` — ${emp.position}` : ''}
                                        {emp.branch ? ` (${emp.branch.name})` : ''}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Oy" error={form.errors.month} required>
                            <Input type="month" value={form.data.month} onChange={(e) => form.setData('month', e.target.value)} required />
                        </Field>
                        <Field label="To'lov sanasi" error={form.errors.payment_date} required>
                            <Input type="date" value={form.data.payment_date} onChange={(e) => form.setData('payment_date', e.target.value)} required />
                        </Field>
                        <Field label="Oklad (so'm)" error={form.errors.amount} required>
                            <Input type="number" min={0} value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} className="font-mono" required />
                        </Field>
                        <Field label="To'lov usuli" error={form.errors.payment_method}>
                            <Select value={form.data.payment_method} onChange={(e) => form.setData('payment_method', e.target.value)}>
                                {['cash', 'card', 'click', 'payme', 'transfer', 'other'].map((m) => (
                                    <option key={m} value={m}>
                                        {PAYMENT_METHOD_LABELS[m]}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Bonus" error={form.errors.bonus}>
                            <Input type="number" min={0} value={form.data.bonus} onChange={(e) => form.setData('bonus', e.target.value)} className="font-mono" placeholder="0" />
                        </Field>
                        <Field label="Ushlab qolish / jarima" error={form.errors.deduction}>
                            <Input type="number" min={0} value={form.data.deduction} onChange={(e) => form.setData('deduction', e.target.value)} className="font-mono" placeholder="0" />
                        </Field>
                        <Field label="Izoh" error={form.errors.notes} className="sm:col-span-2">
                            <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} rows={2} />
                        </Field>
                    </div>
                    <FormActions>
                        <LinkButton href={route('salaries.index')}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing}>
                            To'lash
                        </Button>
                    </FormActions>
                </Card>
                <Card padded className="h-fit space-y-2">
                    <div className="text-xs text-slate-500">Qo'lga beriladi</div>
                    <div className="font-mono text-2xl font-bold text-emerald-600">{formatMoney(totalPay)}</div>
                    {employee && <div className="text-xs text-slate-500">Belgilangan oklad: {formatMoney(employee.salary)}</div>}
                </Card>
            </form>
        </AppLayout>
    );
}
