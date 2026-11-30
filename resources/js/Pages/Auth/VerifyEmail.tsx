import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Alert, Button } from '@/Components/ui';
import GuestLayout from '@/Layouts/GuestLayout';

export default function VerifyEmail({ status }: { status?: string }) {
    const form = useForm({});

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('verification.send'));
    };

    return (
        <GuestLayout title="Emailni tasdiqlang" subtitle="Ro'yxatdan o'tganingiz uchun rahmat! Emailingizga yuborilgan havolani bosing.">
            {status === 'verification-link-sent' && (
                <Alert tone="emerald" className="mb-4">
                    Yangi tasdiqlash havolasi emailingizga yuborildi.
                </Alert>
            )}
            <form onSubmit={submit} className="flex items-center justify-between gap-4">
                <Button type="submit" loading={form.processing}>
                    Qayta yuborish
                </Button>
                <Link href={route('logout')} method="post" as="button" className="text-sm text-slate-500 underline hover:text-slate-800">
                    Chiqish
                </Link>
            </form>
        </GuestLayout>
    );
}
