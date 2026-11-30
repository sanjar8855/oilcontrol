import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Field, Input } from '@/Components/ui';
import GuestLayout from '@/Layouts/GuestLayout';

export default function ConfirmPassword() {
    const form = useForm({ password: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('password.confirm'), { onFinish: () => form.reset() });
    };

    return (
        <GuestLayout title="Parolni tasdiqlang" subtitle="Bu himoyalangan bo'lim. Davom etish uchun parolingizni kiriting.">
            <form onSubmit={submit} className="space-y-5">
                <Field label="Parol" error={form.errors.password} htmlFor="password">
                    <Input id="password" type="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoFocus required />
                </Field>
                <Button type="submit" className="w-full" loading={form.processing}>
                    Tasdiqlash
                </Button>
            </form>
        </GuestLayout>
    );
}
