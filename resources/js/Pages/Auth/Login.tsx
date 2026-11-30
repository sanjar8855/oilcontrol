import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Alert, Button, Checkbox, Field, Input } from '@/Components/ui';
import GuestLayout from '@/Layouts/GuestLayout';

export default function Login({ canResetPassword, status }: { canResetPassword: boolean; status?: string }) {
    const form = useForm({ phone: '', password: '', remember: false });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('login'), { onFinish: () => form.reset('password') });
    };

    return (
        <GuestLayout title="Tizimga kirish" subtitle="Telefon raqamingiz va parolingizni kiriting">
            {status && (
                <Alert tone="emerald" className="mb-4">
                    {status}
                </Alert>
            )}

            <form onSubmit={submit} className="space-y-5">
                <Field label="Telefon raqam" error={form.errors.phone} htmlFor="phone">
                    <Input
                        id="phone"
                        type="tel"
                        placeholder="+998 90 123 45 67"
                        value={form.data.phone}
                        onChange={(e) => form.setData('phone', e.target.value)}
                        autoComplete="username"
                        autoFocus
                        required
                        invalid={!!form.errors.phone}
                    />
                </Field>

                <Field label="Parol" error={form.errors.password} htmlFor="password">
                    <Input
                        id="password"
                        type="password"
                        value={form.data.password}
                        onChange={(e) => form.setData('password', e.target.value)}
                        autoComplete="current-password"
                        required
                        invalid={!!form.errors.password}
                    />
                </Field>

                <div className="flex items-center justify-between">
                    <Checkbox label="Meni eslab qol" checked={form.data.remember} onChange={(e) => form.setData('remember', e.target.checked)} />
                    {canResetPassword && (
                        <Link href={route('password.request')} className="text-sm font-medium text-amber-600 hover:underline">
                            Parolni unutdingizmi?
                        </Link>
                    )}
                </div>

                <Button type="submit" className="w-full" loading={form.processing}>
                    Kirish
                </Button>

                <p className="text-center text-sm text-slate-500">
                    Hisobingiz yo'qmi?{' '}
                    <Link href={route('register')} className="font-semibold text-amber-600 hover:underline">
                        Ro'yxatdan o'ting
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
