import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Alert, Button, cx, Field, Input } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import OnboardingLayout from '@/Layouts/OnboardingLayout';
import { formatMoney, num, today } from '@/lib/format';
import type { Num, Vehicle } from '@/types';

interface SaleProduct {
    id: number;
    name: string;
    unit: string;
    selling_price: Num;
}

/** 3-qadam: birinchi servisni kassadan o'tkazish (eslatmalar avtomatik quriladi). */
export default function OnboardingSale({ vehicle, products }: { vehicle: Vehicle; products: SaleProduct[] }) {
    const [items, setItems] = useState<Record<number, { quantity: number; unit_price: number }>>(() =>
        Object.fromEntries(products.map((p) => [p.id, { quantity: 1, unit_price: num(p.selling_price) }])),
    );
    const form = useForm({ odometer_reading: '' });
    const errors = form.errors as Record<string, string>;
    const total = Object.values(items).reduce((s, i) => s + i.quantity * i.unit_price, 0);

    const toggle = (p: SaleProduct) =>
        setItems((s) => {
            const next = { ...s };
            if (next[p.id]) delete next[p.id];
            else next[p.id] = { quantity: 1, unit_price: num(p.selling_price) };
            return next;
        });

    const submit = () => {
        form.transform((data) => ({
            vehicle_id: vehicle.id,
            service_date: today(),
            odometer_reading: num(data.odometer_reading),
            next_service_km: 5000,
            service_type: 'Birinchi servis',
            products: Object.entries(items).map(([id, v]) => ({ id: Number(id), ...v })),
        }));
        form.post(route('service-logs.store'));
    };

    return (
        <OnboardingLayout step={3} title="Birinchi servisni kiriting" description="Probegni yozing va ishlatilgan mahsulotlarni belgilang — tizim keyingi servis va eslatmalarni o'zi hisoblaydi.">
            <div className="mb-5 flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <PlateBadge plate={vehicle.plate_number} />
                <span className="text-sm font-semibold">
                    {vehicle.client?.name} — {vehicle.make}
                </span>
            </div>

            {(errors.error || Object.keys(errors).length > 1) && (
                <Alert tone="red" className="mb-4">
                    {errors.error ?? Object.values(errors).join(' · ')}
                </Alert>
            )}

            <Field label="Hozirgi probeg (km)" error={errors.odometer_reading} required>
                <Input type="number" min={0} value={form.data.odometer_reading} onChange={(e) => form.setData('odometer_reading', e.target.value)} className="font-mono font-bold" placeholder="85000" autoFocus />
            </Field>

            <ul className="mt-5 space-y-3">
                {products.map((p) => {
                    const item = items[p.id];
                    return (
                        <li key={p.id} className={cx('rounded-xl border p-4', item ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-500/5' : 'border-slate-200 dark:border-slate-800')}>
                            <label className="flex cursor-pointer items-center gap-3">
                                <input type="checkbox" className="size-4 accent-amber-500" checked={!!item} onChange={() => toggle(p)} />
                                <span className="flex-1 font-semibold">{p.name}</span>
                                {item && <span className="font-mono text-sm font-bold">{formatMoney(item.quantity * item.unit_price)}</span>}
                            </label>
                            {item && (
                                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                                    <label>
                                        <span className="mb-1 block text-slate-500">Miqdor ({p.unit})</span>
                                        <Input type="number" min={0.01} step="0.01" value={item.quantity} onChange={(e) => setItems((s) => ({ ...s, [p.id]: { ...item, quantity: num(e.target.value) } }))} className="h-9 font-mono" />
                                    </label>
                                    <label>
                                        <span className="mb-1 block text-slate-500">Narx (so'm)</span>
                                        <Input type="number" min={0} value={item.unit_price} onChange={(e) => setItems((s) => ({ ...s, [p.id]: { ...item, unit_price: num(e.target.value) } }))} className="h-9 font-mono" />
                                    </label>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-white dark:bg-slate-950">
                <span className="text-sm">Jami</span>
                <span className="font-mono text-lg font-bold">{formatMoney(total)}</span>
            </div>

            <Button className="mt-5 w-full" onClick={submit} loading={form.processing} disabled={Object.keys(items).length === 0}>
                Savdoni saqlash →
            </Button>
        </OnboardingLayout>
    );
}
