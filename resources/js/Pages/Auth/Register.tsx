import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Field, Input } from '@/Components/ui';
import GuestLayout from '@/Layouts/GuestLayout';

export default function Register() {
    const form = useForm({ name: '', phone: '', password: '', password_confirmation: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('register'), { onFinish: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <GuestLayout title="Ro'yxatdan o'tish" subtitle="30 kunlik bepul sinov muddati — karta talab qilinmaydi">
            <form onSubmit={submit} className="space-y-5">
                <Field label="Ismingiz" error={form.errors.name} htmlFor="name">
                    <Input id="name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} autoComplete="name" autoFocus required />
                </Field>

                <Field label="Telefon raqam" error={form.errors.phone} htmlFor="phone">
                    <Input
                        id="phone"
                        type="tel"
                        placeholder="+998 90 123 45 67"
                        value={form.data.phone}
                        onChange={(e) => form.setData('phone', e.target.value)}
                        autoComplete="tel"
                        required
                    />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Parol" error={form.errors.password} htmlFor="password">
                        <Input
                            id="password"
                            type="password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            autoComplete="new-password"
                            required
                        />
                    </Field>
                    <Field label="Parolni tasdiqlang" error={form.errors.password_confirmation} htmlFor="password_confirmation">
                        <Input
                            id="password_confirmation"
                            type="password"
                            value={form.data.password_confirmation}
                            onChange={(e) => form.setData('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                            required
                        />
                    </Field>
                </div>

                <Button type="submit" className="w-full" loading={form.processing}>
                    Ro'yxatdan o'tish
                </Button>

                <p className="text-center text-sm text-slate-500">
                    Hisobingiz bormi?{' '}
                    <Link href={route('login')} className="font-semibold text-amber-600 hover:underline">
                        Kirish
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
