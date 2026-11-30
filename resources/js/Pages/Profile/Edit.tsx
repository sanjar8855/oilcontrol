import { Link, useForm, usePage } from '@inertiajs/react';
import { ShieldAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, CardHeader, DescriptionList, Field, Input, Modal, PageHeader, Select } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { PLAN_LABELS } from '@/lib/format';

export default function ProfileEdit({ mustVerifyEmail, status }: { mustVerifyEmail: boolean; status?: string }) {
    const { auth, subscription } = usePage().props;
    const user = auth.user!;

    return (
        <AppLayout title="Profil">
            <PageHeader title="Profil" description="Shaxsiy ma'lumotlar, interfeys tili va xavfsizlik" />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <ProfileInfoForm mustVerifyEmail={mustVerifyEmail} status={status} />
                    <PasswordForm />
                    <DeleteAccount />
                </div>

                {subscription && (
                    <Card className="h-fit">
                        <CardHeader title="Obuna" actions={subscription.active ? <Badge tone="emerald">{subscription.onTrial ? 'Sinov' : 'Faol'}</Badge> : <Badge tone="red">Tugagan</Badge>} />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    ['Tarif', PLAN_LABELS[subscription.plan] ?? subscription.plan],
                                    ['Qolgan kunlar', subscription.daysRemaining ?? '∞'],
                                    ['Rolingiz', user.role ?? '—'],
                                ]}
                            />
                        </div>
                        {user.role === 'director' && (
                            <p className="px-5 pb-5 text-xs text-slate-500">Tarifni uzaytirish yoki o'zgartirish uchun OilControl qo'llab-quvvatlash xizmatiga murojaat qiling. To'lovdan so'ng muddat avtomatik uzaytiriladi.</p>
                        )}
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}

function ProfileInfoForm({ mustVerifyEmail, status }: { mustVerifyEmail: boolean; status?: string }) {
    const user = usePage().props.auth.user!;
    const form = useForm({
        name: user.name,
        phone: user.phone ?? '',
        phone_secondary: user.phone_secondary ?? '',
        email: user.email ?? '',
        locale: user.locale ?? 'uz',
        position: user.position ?? '',
        address: user.address ?? '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.patch(route('profile.update'), { preserveScroll: true });
    };

    return (
        <Card>
            <CardHeader title="Shaxsiy ma'lumotlar" />
            <form onSubmit={submit} className="grid gap-5 p-5 sm:grid-cols-2">
                <Field label="Ism" error={form.errors.name} required>
                    <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                </Field>
                <Field label="Telefon (login)" error={form.errors.phone} required>
                    <Input type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} required />
                </Field>
                <Field label="Email" error={form.errors.email}>
                    <Input type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                </Field>
                <Field label="Qo'shimcha telefon" error={form.errors.phone_secondary}>
                    <Input type="tel" value={form.data.phone_secondary} onChange={(e) => form.setData('phone_secondary', e.target.value)} />
                </Field>
                <Field label="Interfeys tili" error={form.errors.locale}>
                    <Select value={form.data.locale} onChange={(e) => form.setData('locale', e.target.value as 'uz' | 'ru')}>
                        <option value="uz">O'zbekcha</option>
                        <option value="ru">Русский</option>
                    </Select>
                </Field>
                <Field label="Lavozim" error={form.errors.position}>
                    <Input value={form.data.position} onChange={(e) => form.setData('position', e.target.value)} />
                </Field>
                <Field label="Manzil" error={form.errors.address} className="sm:col-span-2">
                    <Input value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} />
                </Field>

                {mustVerifyEmail && user.email && (
                    <p className="text-xs text-slate-500 sm:col-span-2">
                        Emailingiz tasdiqlanmagan.{' '}
                        <Link href={route('verification.send')} method="post" as="button" className="font-semibold text-amber-600 underline">
                            Tasdiqlash xatini qayta yuborish
                        </Link>
                        {status === 'verification-link-sent' && <span className="ml-1 text-emerald-600">Yuborildi.</span>}
                    </p>
                )}

                <div className="flex items-center gap-3 sm:col-span-2">
                    <Button type="submit" loading={form.processing}>
                        Saqlash
                    </Button>
                    {form.recentlySuccessful && <span className="text-sm text-emerald-600">Saqlandi ✓</span>}
                </div>
            </form>
        </Card>
    );
}

function PasswordForm() {
    const form = useForm({ current_password: '', password: '', password_confirmation: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('password.update'), { preserveScroll: true, onSuccess: () => form.reset(), onError: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <Card>
            <CardHeader title="Parolni almashtirish" description="Kamida 8 belgidan iborat murakkab parol tanlang" />
            <form onSubmit={submit} className="grid gap-5 p-5 sm:grid-cols-3">
                <Field label="Joriy parol" error={form.errors.current_password}>
                    <Input type="password" value={form.data.current_password} onChange={(e) => form.setData('current_password', e.target.value)} autoComplete="current-password" />
                </Field>
                <Field label="Yangi parol" error={form.errors.password}>
                    <Input type="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoComplete="new-password" />
                </Field>
                <Field label="Tasdiqlang" error={form.errors.password_confirmation}>
                    <Input type="password" value={form.data.password_confirmation} onChange={(e) => form.setData('password_confirmation', e.target.value)} autoComplete="new-password" />
                </Field>
                <div className="flex items-center gap-3 sm:col-span-3">
                    <Button type="submit" variant="dark" loading={form.processing}>
                        Parolni yangilash
                    </Button>
                    {form.recentlySuccessful && <span className="text-sm text-emerald-600">Yangilandi ✓</span>}
                </div>
            </form>
        </Card>
    );
}

function DeleteAccount() {
    const [open, setOpen] = useState(false);
    const form = useForm({ password: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.delete(route('profile.destroy'), { preserveScroll: true, onSuccess: () => setOpen(false), onFinish: () => form.reset() });
    };

    return (
        <Card padded className="border-red-200 dark:border-red-900/60">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-red-600">
                        <ShieldAlert className="size-4" /> Hisobni o'chirish
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Hisob o'chirilgach, unga bog'liq ma'lumotlar qayta tiklanmaydi.</p>
                </div>
                <Button variant="danger" onClick={() => setOpen(true)}>
                    Hisobni o'chirish
                </Button>
            </div>
            <Modal
                open={open}
                onClose={() => setOpen(false)}
                title="Hisobni o'chirishni tasdiqlang"
                size="sm"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setOpen(false)}>
                            Bekor qilish
                        </Button>
                        <Button variant="danger" type="submit" form="delete-account" loading={form.processing}>
                            O'chirish
                        </Button>
                    </>
                }
            >
                <form id="delete-account" onSubmit={submit} className="space-y-3">
                    <Alert tone="red">Bu amalni qaytarib bo'lmaydi.</Alert>
                    <Field label="Parolingiz" error={form.errors.password}>
                        <Input type="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoFocus />
                    </Field>
                </form>
            </Modal>
        </Card>
    );
}
