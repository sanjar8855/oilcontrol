import axios, { AxiosError } from 'axios';
import { Droplets } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { StaffSession } from '../lib/session';
import { haptic, initData } from '../lib/telegram';
import { Button, Field, Input, Segmented } from '../ui';

type Mode = 'login' | 'register';

/** Telegram akkaunt hali bog'lanmagan: login/parol bilan kirish yoki ro'yxatdan o'tish. */
export default function AuthScreen({ onDone }: { onDone: (s: StaffSession) => void }) {
    const [mode, setMode] = useState<Mode>('login');
    const [data, setData] = useState({ name: '', phone: '+998', password: '', password_confirmation: '' });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [message, setMessage] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const set = (k: keyof typeof data, v: string) => setData((d) => ({ ...d, [k]: v }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setErrors({});
        setMessage(null);
        try {
            const payload = mode === 'login' ? { phone: data.phone, password: data.password } : data;
            const res = await axios.post(`/staff/auth/${mode}`, { ...payload, initData: initData() }, { headers: { Accept: 'application/json' } });
            haptic('success');
            onDone(res.data);
        } catch (err) {
            haptic('error');
            const res = (err as AxiosError<{ errors?: Record<string, string[]>; message?: string; reason?: string }>).response;
            if (res?.status === 422 && res.data.errors) {
                setErrors(Object.fromEntries(Object.entries(res.data.errors).map(([k, v]) => [k, v[0]])));
            } else if (res?.data?.reason === 'superadmin') {
                setMessage('Superadmin funksiyalari faqat saytda ishlaydi.');
            } else {
                setMessage(res?.data?.message ?? "Bog'lanishda xatolik. Qayta urinib ko'ring.");
            }
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
            <div className="mb-8 text-center">
                <span className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-amber-500 text-slate-950">
                    <Droplets className="size-7" />
                </span>
                <h1 className="text-2xl font-bold">OilControl</h1>
                <p className="mt-1 text-sm text-slate-500">Ustaxonangizni Telegram'dan boshqaring</p>
            </div>

            <Segmented<Mode>
                value={mode}
                onChange={(m) => (setMode(m), setErrors({}), setMessage(null))}
                options={[
                    ['login', 'Kirish'],
                    ['register', "Ro'yxatdan o'tish"],
                ]}
            />

            <form onSubmit={submit} className="mt-5 space-y-4">
                {mode === 'register' && (
                    <Field label="Ismingiz" error={errors.name}>
                        <Input value={data.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" invalid={!!errors.name} />
                    </Field>
                )}
                <Field label="Telefon raqam" error={errors.phone}>
                    <Input value={data.phone} onChange={(e) => set('phone', e.target.value)} type="tel" inputMode="tel" autoComplete="tel" invalid={!!errors.phone} />
                </Field>
                <Field label="Parol" error={errors.password}>
                    <Input
                        value={data.password}
                        onChange={(e) => set('password', e.target.value)}
                        type="password"
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        invalid={!!errors.password}
                    />
                </Field>
                {mode === 'register' && (
                    <Field label="Parolni takrorlang" error={errors.password_confirmation}>
                        <Input value={data.password_confirmation} onChange={(e) => set('password_confirmation', e.target.value)} type="password" autoComplete="new-password" />
                    </Field>
                )}

                {message && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">{message}</p>}

                <Button type="submit" loading={busy}>
                    {mode === 'login' ? 'Kirish' : "Ro'yxatdan o'tish"}
                </Button>
                {mode === 'register' && <p className="text-center text-xs text-slate-500">30 kunlik bepul sinov muddati beriladi</p>}
            </form>
        </div>
    );
}
