import { Link, useForm } from '@inertiajs/react';
import { Send } from 'lucide-react';
import type { FormEvent } from 'react';
import QrCode from '@/Components/QrCode';
import { Alert, Button, Field, Input } from '@/Components/ui';
import GuestLayout from '@/Layouts/GuestLayout';

/** Xodim hisobini Telegram bot orqali tasdiqlash: botga o'ting → kelgan 6 xonali kodni kiriting. */
export default function TelegramVerify({ deepLink, status }: { deepLink: string; status?: string }) {
    const form = useForm({ code: '' });
    const resend = useForm({});

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('telegram.verify.code'), { onFinish: () => form.reset('code') });
    };

    return (
        <GuestLayout title="Telegram orqali tasdiqlash" subtitle="Hisobingiz xavfsizligi uchun Telegram botimizga ulaning">
            {status && (
                <Alert tone="emerald" className="mb-4">
                    {status}
                </Alert>
            )}
            <ol className="space-y-5">
                <li>
                    <div className="mb-2 text-sm font-semibold">1. Botni oching va «Start» bosing</div>
                    <div className="flex items-center gap-4">
                        <QrCode value={deepLink} size={128} />
                        <a href={deepLink} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-white hover:bg-sky-400">
                            <Send className="size-4" /> Telegramda ochish
                        </a>
                    </div>
                </li>
                <li>
                    <div className="mb-2 text-sm font-semibold">2. Bot yuborgan 6 xonali kodni kiriting</div>
                    <form onSubmit={submit} className="flex gap-2">
                        <Field error={form.errors.code} className="flex-1">
                            <Input
                                value={form.data.code}
                                onChange={(e) => form.setData('code', e.target.value.replace(/\D/g, '').slice(0, 6))}
                                inputMode="numeric"
                                placeholder="123456"
                                className="text-center font-mono text-lg tracking-[0.4em]"
                                autoFocus
                            />
                        </Field>
                        <Button type="submit" loading={form.processing} disabled={form.data.code.length !== 6}>
                            Tasdiqlash
                        </Button>
                    </form>
                </li>
            </ol>
            <div className="mt-6 flex items-center justify-between text-sm">
                <button type="button" onClick={() => resend.post(route('telegram.verify.resend'))} disabled={resend.processing} className="text-amber-600 hover:underline disabled:opacity-50">
                    Kodni qayta yuborish
                </button>
                <Link href={route('logout')} method="post" as="button" className="text-slate-500 hover:underline">
                    Chiqish
                </Link>
            </div>
        </GuestLayout>
    );
}
