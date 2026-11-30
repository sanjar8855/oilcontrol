import { useForm } from '@inertiajs/react';
import { BellRing, PartyPopper } from 'lucide-react';
import { Button, StatCard } from '@/Components/ui';
import OnboardingLayout from '@/Layouts/OnboardingLayout';
import { formatDate, formatMoney, formatQty } from '@/lib/format';
import type { Num } from '@/types';

/** 4-qadam: natija — ombor qoldig'i, foyda va rejalashtirilgan eslatmalar. */
export default function OnboardingResult({ products, saleTotal, profit, reminders }: { products: { id: number; name: string; unit: string; stock_quantity: Num }[]; saleTotal: number; profit: number; reminders: string[] }) {
    const form = useForm({});

    return (
        <OnboardingLayout step={4} title="Tabriklaymiz! Tizim ishga tushdi" description="Mana birinchi savdongiz natijasi. O'qitish uchun kiritilgan ma'lumotlar yakunlashda tozalanadi.">
            <div className="mb-5 flex justify-center">
                <PartyPopper className="size-12 text-amber-500" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <StatCard label="Savdo summasi" value={formatMoney(saleTotal)} />
                <StatCard label="Foyda" value={formatMoney(profit)} tone="emerald" />
            </div>

            <div className="mt-5">
                <h3 className="mb-2 text-sm font-bold">Ombor qoldig'i (FIFO bo'yicha kamaydi)</h3>
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {products.map((p) => (
                        <li key={p.id} className="flex justify-between px-4 py-2.5 text-sm">
                            <span>{p.name}</span>
                            <span className="font-mono font-semibold">{formatQty(p.stock_quantity, p.unit)}</span>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-500/10">
                <div className="flex items-center gap-2 text-sm font-bold text-sky-900 dark:text-sky-200">
                    <BellRing className="size-4" /> Rejalashtirilgan Telegram eslatmalar
                </div>
                {reminders.length ? (
                    <ul className="mt-2 space-y-1 font-mono text-sm">
                        {reminders.map((date, i) => (
                            <li key={i}>• {formatDate(date)}</li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-2 text-sm text-sky-800 dark:text-sky-300">Keyingi servis yaqin — eslatmalar keyingi servislardan keyin quriladi.</p>
                )}
            </div>

            <Button className="mt-6 w-full" onClick={() => form.post(route('onboarding.finish'))} loading={form.processing}>
                Yakunlash va ishni boshlash
            </Button>
        </OnboardingLayout>
    );
}
