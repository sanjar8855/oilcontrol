import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Alert, Button, Field, Input } from '@/Components/ui';
import GuestLayout from '@/Layouts/GuestLayout';

export default function ForgotPassword({ status }: { status?: string }) {
    const form = useForm({ email: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('password.email'));
    };

    return (
        <GuestLayout title="Parolni tiklash" subtitle="Email manzilingizni kiriting — parolni yangilash havolasini yuboramiz">
            {status && (
                <Alert tone="emerald" className="mb-4">
                    {status}
                </Alert>
            )}
            <form onSubmit={submit} className="space-y-5">
                <Field label="Email" error={form.errors.email} htmlFor="email">
                    <Input id="email" type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} autoFocus required />
                </Field>
                <Button type="submit" className="w-full" loading={form.processing}>
                    Havolani yuborish
                </Button>
                <p className="text-center text-sm">
                    <Link href={route('login')} className="font-semibold text-amber-600 hover:underline">
                        Kirish sahifasiga qaytish
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
