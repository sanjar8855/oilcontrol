import { router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Button, Card, cx, Input } from '@/Components/ui';
import { today } from '@/lib/format';

const shift = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const monthStart = () => `${today().slice(0, 8)}01`;

/** Hisobotlar uchun sana oralig'i: tezkor tugmalar + qo'lda tanlash, bitta qatorda. */
export default function DateRangeFilter({ routeName, from, to }: { routeName: string; from: string; to: string }) {
    const [range, setRange] = useState({ date_from: from, date_to: to });

    const go = (date_from: string, date_to: string) => router.get(route(routeName), { date_from, date_to }, { preserveState: true, preserveScroll: true });

    const presets: [string, string, string][] = [
        ['Bugun', today(), today()],
        ['7 kun', shift(-6), today()],
        ['30 kun', shift(-29), today()],
        ['Shu oy', monthStart(), today()],
    ];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        go(range.date_from, range.date_to);
    };

    return (
        <Card className="flex flex-wrap items-center gap-3 p-3">
            <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
                {presets.map(([label, f, t]) => (
                    <button
                        key={label}
                        type="button"
                        onClick={() => go(f, t)}
                        className={cx('rounded-md px-3 py-1.5 font-semibold', from === f && to === t ? 'bg-white shadow-2xs dark:bg-slate-950' : 'text-slate-500')}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
                <Input type="date" value={range.date_from} onChange={(e) => setRange({ ...range, date_from: e.target.value })} className="h-9 w-40" aria-label="Dan" />
                <span className="text-slate-400">—</span>
                <Input type="date" value={range.date_to} onChange={(e) => setRange({ ...range, date_to: e.target.value })} className="h-9 w-40" aria-label="Gacha" />
                <Button type="submit" size="sm" variant="dark">
                    Ko'rsatish
                </Button>
            </form>
        </Card>
    );
}
