import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, CardHeader, Field, FormActions, Input, LinkButton, Select, Textarea } from '@/Components/ui';
import { num } from '@/lib/format';
import type { Branch, User } from '@/types';

export default function UserForm({ user, branches, roles }: { user?: User; branches: Pick<Branch, 'id' | 'name' | 'code'>[]; roles: { value: string; label: string }[] }) {
    const form = useForm({
        name: user?.name ?? '',
        phone: user?.phone ?? '',
        phone_secondary: user?.phone_secondary ?? '',
        password: '',
        password_confirmation: '',
        role: user?.role ?? 'employee',
        branch_id: user?.branch_id ? String(user.branch_id) : '',
        position: user?.position ?? '',
        salary: user?.salary ? String(num(user.salary)) : '',
        hire_date: user?.hire_date?.slice(0, 10) ?? '',
        employment_status: user?.employment_status ?? 'active',
        address: user?.address ?? '',
    });

    const needsBranch = form.data.role === 'manager' || form.data.role === 'employee';

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({ ...data, branch_id: needsBranch ? data.branch_id || null : null }));
        if (user) form.put(route('users.update', user.id));
        else form.post(route('users.store'));
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <Card>
                <CardHeader title="Kirish ma'lumotlari va rol" />
                <div className="grid gap-5 p-5 sm:grid-cols-2">
                    <Field label="F.I.Sh." error={form.errors.name} required>
                        <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus />
                    </Field>
                    <Field label="Telefon (login)" error={form.errors.phone} required>
                        <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} placeholder="+998 90 123 45 67" required />
                    </Field>
                    <Field label={user ? 'Yangi parol (ixtiyoriy)' : 'Parol'} error={form.errors.password} required={!user}>
                        <Input type="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoComplete="new-password" required={!user} />
                    </Field>
                    <Field label="Parolni tasdiqlang" error={form.errors.password_confirmation} required={!user}>
                        <Input type="password" value={form.data.password_confirmation} onChange={(e) => form.setData('password_confirmation', e.target.value)} autoComplete="new-password" required={!user && !!form.data.password} />
                    </Field>
                    <Field label="Rol" error={form.errors.role} required>
                        <Select value={form.data.role} onChange={(e) => form.setData('role', e.target.value as User['role'] & string)}>
                            {roles.map((role) => (
                                <option key={role.value} value={role.value}>
                                    {role.label}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    {needsBranch && (
                        <Field label="Filial" error={form.errors.branch_id} required hint="Menejer va xodim faqat o'z filialini ko'radi">
                            <Select value={form.data.branch_id} onChange={(e) => form.setData('branch_id', e.target.value)} required>
                                <option value="">Tanlang</option>
                                {branches.map((branch) => (
                                    <option key={branch.id} value={branch.id}>
                                        {branch.name} {branch.code ? `(${branch.code})` : ''}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    )}
                </div>
            </Card>

            <Card>
                <CardHeader title="Ish va maosh" />
                <div className="grid gap-5 p-5 sm:grid-cols-2">
                    <Field label="Lavozim" error={form.errors.position}>
                        <Input value={form.data.position} onChange={(e) => form.setData('position', e.target.value)} placeholder="Usta, kassir, menejer…" />
                    </Field>
                    <Field label="Oylik oklad (so'm)" error={form.errors.salary}>
                        <Input type="number" min={0} value={form.data.salary} onChange={(e) => form.setData('salary', e.target.value)} className="font-mono" />
                    </Field>
                    <Field label="Ishga qabul sanasi" error={form.errors.hire_date}>
                        <Input type="date" value={form.data.hire_date} onChange={(e) => form.setData('hire_date', e.target.value)} />
                    </Field>
                    <Field label="Holati" error={form.errors.employment_status}>
                        <Select value={form.data.employment_status} onChange={(e) => form.setData('employment_status', e.target.value as 'active')}>
                            <option value="active">Faol</option>
                            <option value="on_leave">Ta'tilda</option>
                            <option value="terminated">Ishdan bo'shagan</option>
                        </Select>
                    </Field>
                    <Field label="Qo'shimcha telefon" error={form.errors.phone_secondary}>
                        <Input type="tel" value={form.data.phone_secondary} onChange={(e) => form.setData('phone_secondary', e.target.value)} />
                    </Field>
                    <Field label="Manzil" error={form.errors.address}>
                        <Textarea value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} rows={1} />
                    </Field>
                </div>
            </Card>

            <FormActions>
                <LinkButton href={user ? route('users.show', user.id) : route('users.index')}>Bekor qilish</LinkButton>
                <Button type="submit" loading={form.processing}>
                    Saqlash
                </Button>
            </FormActions>
        </form>
    );
}
