import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Field, Input } from '@/Components/ui';
import GuestLayout from '@/Layouts/GuestLayout';

export default function ResetPassword({ email, token }: { email: string; token: string }) {
    const form = useForm({ token, email, password: '', password_confirmation: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('password.store'), { onFinish: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <GuestLayout title="Yangi parol">
            <form onSubmit={submit} className="space-y-5">
                <Field label="Email" error={form.errors.email} htmlFor="email">
                    <Input id="email" type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} required />
                </Field>
                <Field label="Yangi parol" error={form.errors.password} htmlFor="password">
                    <Input id="password" type="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoFocus required />
                </Field>
                <Field label="Parolni tasdiqlang" error={form.errors.password_confirmation} htmlFor="password_confirmation">
                    <Input
                        id="password_confirmation"
                        type="password"
                        value={form.data.password_confirmation}
                        onChange={(e) => form.setData('password_confirmation', e.target.value)}
                        required
                    />
                </Field>
                <Button type="submit" className="w-full" loading={form.processing}>
                    Parolni yangilash
                </Button>
            </form>
        </GuestLayout>
    );
}
