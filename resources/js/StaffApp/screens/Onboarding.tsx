import { Check, GraduationCap } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatMoney, formatQty, normalizePlate } from '@/lib/format';
import { Fields } from '../form';
import { useForm, usePage, useToast } from '../lib/hooks';
import { firstError, send } from '../lib/http';
import { EntryContext, NavProvider } from '../lib/nav';
import { useSession } from '../lib/session';
import { confirmAsk } from '../lib/telegram';
import { Button, cx, Gate, Input, Info, Row, Section } from '../ui';
import PosForm, { type PosProduct } from './service/Pos';

type Step = 'products' | 'vehicle' | 'sale' | 'result';

const STEPS: [Step, string][] = [
    ['products', 'Mahsulotlar'],
    ['vehicle', 'Mashina'],
    ['sale', 'Sotuv'],
    ['result', 'Natija'],
];

/**
 * O'quv sikli (saytdagi bilan umumiy holat: workshops.onboarding_step).
 * Har qadamda "O'tkazib yuborish" — onboarding.skip.
 */
export default function Onboarding({ step }: { step: Step }) {
    const { refresh } = useSession();
    const toast = useToast();
    const [skipping, setSkipping] = useState(false);

    const skip = async () => {
        if (!(await confirmAsk("O'quv siklini o'tkazib yuborasizmi? Kiritilgan namunaviy ma'lumotlar o'chiriladi."))) return;
        setSkipping(true);
        const res = await send('post', route('onboarding.skip'));
        setSkipping(false);
        if (!res.ok) return toast.show(firstError(res) ?? 'Xatolik', 'error');
        await refresh();
    };

    const index = STEPS.findIndex(([s]) => s === step);

    return (
        <NavProvider>
            <EntryContext.Provider value={{ key: index, name: step, params: {}, rev: 0 }}>
                <div className="mx-auto max-w-lg space-y-4 px-4 pt-5 pb-10">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
                            <GraduationCap className="size-5" />
                        </span>
                        <div className="flex-1">
                            <h1 className="text-lg font-bold">Tizim bilan tanishuv</h1>
                            <p className="text-xs text-slate-500">
                                {index + 1}-qadam / 4 — {STEPS[index]?.[1]}
                            </p>
                        </div>
                        <button type="button" onClick={skip} disabled={skipping} className="text-sm font-semibold text-slate-500">
                            O'tkazib yuborish
                        </button>
                    </div>
                    <div className="flex gap-1.5">
                        {STEPS.map(([s], i) => (
                            <span key={s} className={cx('h-1.5 flex-1 rounded-full', i <= index ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-800')} />
                        ))}
                    </div>

                    {step === 'products' && <ProductsStep />}
                    {step === 'vehicle' && <VehicleStep />}
                    {step === 'sale' && <SaleStep />}
                    {step === 'result' && <ResultStep />}
                </div>
            </EntryContext.Provider>
        </NavProvider>
    );
}

function ProductsStep() {
    const { refresh } = useSession();
    const state = usePage<{ products: { id: number; name: string; unit: string }[] }>(route('onboarding.products'));
    const [rows, setRows] = useState<Record<number, { on: boolean; stock_quantity: string; purchase_price: string; selling_price: string }>>({});
    const form = useForm({});

    const toggle = (id: number) =>
        setRows((r) => ({ ...r, [id]: r[id] ? { ...r[id], on: !r[id].on } : { on: true, stock_quantity: '10', purchase_price: '', selling_price: '' } }));
    const setRow = (id: number, k: 'stock_quantity' | 'purchase_price' | 'selling_price', v: string) => setRows((r) => ({ ...r, [id]: { ...r[id], [k]: v } }));

    const save = async () => {
        const items = Object.entries(rows)
            .filter(([, r]) => r.on)
            .map(([id, r]) => ({ global_product_id: Number(id), stock_quantity: Number(r.stock_quantity || 0), purchase_price: Number(r.purchase_price || 0), selling_price: Number(r.selling_price || 0) }));
        const res = await form.submit('post', route('onboarding.products.store'), { items });
        if (res?.ok) await refresh();
    };

    return (
        <>
            <p className="text-sm text-slate-600 dark:text-slate-400">Omboringizdagi bir nechta mahsulotni belgilang: qoldiq va narxlarini kiriting.</p>
            <Gate state={state}>
                {({ products }) => (
                    <Section>
                        {products.map((p) => {
                            const r = rows[p.id];
                            return (
                                <div key={p.id}>
                                    <Row title={p.name} subtitle={p.unit} right={r?.on ? <Check className="size-5 text-amber-600" /> : undefined} onClick={() => toggle(p.id)} />
                                    {r?.on && (
                                        <div className="grid grid-cols-3 gap-2 px-4 pb-3">
                                            <Input inputMode="decimal" value={r.stock_quantity} onChange={(e) => setRow(p.id, 'stock_quantity', e.target.value)} placeholder="Qoldiq" />
                                            <Input inputMode="decimal" value={r.purchase_price} onChange={(e) => setRow(p.id, 'purchase_price', e.target.value)} placeholder="Kirim" />
                                            <Input inputMode="decimal" value={r.selling_price} onChange={(e) => setRow(p.id, 'selling_price', e.target.value)} placeholder="Sotuv" />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </Section>
                )}
            </Gate>
            {form.errors.items && <p className="text-sm text-red-600">Kamida bitta mahsulot tanlang</p>}
            <Button onClick={save} loading={form.processing} disabled={!Object.values(rows).some((r) => r.on)}>
                Davom etish
            </Button>
        </>
    );
}

function VehicleStep() {
    const { refresh } = useSession();
    const form = useForm({ name: '', phone: '+998', plate_number: '', make: '' });
    const save = async () => {
        const res = await form.submit('post', route('onboarding.vehicle.store'));
        if (res?.ok) await refresh();
    };
    return (
        <>
            <p className="text-sm text-slate-600 dark:text-slate-400">Birinchi mijozingiz va uning mashinasini qo'shing (masalan, o'zingiz).</p>
            <Fields
                form={form}
                fields={[
                    { name: 'name', label: 'Mijoz ismi', required: true },
                    { name: 'phone', label: 'Telefon', type: 'tel', required: true },
                    { name: 'plate_number', label: 'Davlat raqami', required: true, placeholder: '01A777AA', transform: normalizePlate },
                    { name: 'make', label: 'Mashina modeli', required: true, placeholder: 'Cobalt' },
                ]}
            />
            <Button onClick={save} loading={form.processing}>
                Davom etish
            </Button>
        </>
    );
}

function SaleStep() {
    const { refresh } = useSession();
    const state = usePage<{ vehicle: { id: number; make: string; model: string | null; plate_number: string | null; avg_monthly_km: number | null; client: { name: string; branch_id: number | null } }; products: PosProduct[] }>(
        route('onboarding.sale'),
    );
    return (
        <>
            <p className="text-sm text-slate-600 dark:text-slate-400">Endi birinchi sotuvni qilib ko'ring — mahsulot ombordan avtomatik kamayadi, mijozga eslatma rejalashtiriladi.</p>
            <Gate state={state}>
                {({ vehicle: v, products }) => (
                    <PosForm
                        lockVehicle
                        initialVehicleId={v.id}
                        vehicles={[{ id: v.id, label: `${v.client.name} — ${v.make} ${v.model ?? ''} ${v.plate_number ?? ''}`, avg_monthly_km: v.avg_monthly_km, suggested_odometer_reading: null, branch_id: v.client.branch_id }]}
                        products={products}
                        onSaved={() => void refresh()}
                    />
                )}
            </Gate>
        </>
    );
}

function ResultStep() {
    const { refresh } = useSession();
    const toast = useToast();
    const [busy, setBusy] = useState(false);
    const state = usePage<{ products: { id: number; name: string; unit: string; stock_quantity: string }[]; saleTotal: number; profit: number; reminders: string[] }>(route('onboarding.result'));

    const finish = async () => {
        setBusy(true);
        const res = await send('post', route('onboarding.finish'));
        setBusy(false);
        if (!res.ok) return toast.show(firstError(res) ?? 'Xatolik', 'error');
        toast.show('Tayyor! Endi haqiqiy ishni boshlashingiz mumkin');
        await refresh();
    };

    return (
        <Gate state={state}>
            {(p) => (
                <>
                    <Section title="Natija">
                        <Info
                            items={[
                                ['Sotuv summasi', formatMoney(p.saleTotal)],
                                ['Foyda', formatMoney(p.profit)],
                                ['Eslatmalar', p.reminders.map(formatDate).join(', ') || '—'],
                            ]}
                        />
                    </Section>
                    <Section title="Ombor qoldig'i">
                        {p.products.map((pr) => (
                            <Row key={pr.id} title={pr.name} right={formatQty(pr.stock_quantity, pr.unit)} />
                        ))}
                    </Section>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Yakunlaganingizda namunaviy ma'lumotlar tozalanadi va tizim ishga tayyor bo'ladi.</p>
                    <Button onClick={finish} loading={busy}>
                        Yakunlash
                    </Button>
                </>
            )}
        </Gate>
    );
}
