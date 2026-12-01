import { Minus, Plus, Sparkles, Trash2, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatKm, formatMoney, formatNumber, formatQty, num, today } from '@/lib/format';
import type { Num } from '@/types';
import { useForm } from '../../lib/hooks';
import { json, type SendResult } from '../../lib/http';
import { Badge, Button, cx, Field, Input, Row, SearchBar, Section, Segmented, Sheet, Textarea, Toggle } from '../../ui';

export interface PosProduct {
    id: number;
    name: string;
    unit: string;
    selling_price: Num;
    stock_quantity: Num;
    branch_id?: number | null;
}

export interface PosVehicle {
    id: number;
    label: string;
    avg_monthly_km: number | null;
    suggested_odometer_reading: number | null;
    branch_id: number | null;
}

interface CarModelInfo {
    oil_capacity_liters: Num | null;
    antifreeze_capacity_min_liters: Num | null;
    antifreeze_capacity_max_liters: Num | null;
    recommended_products: (PosProduct & { quantity: number })[];
}

interface Line {
    key: string;
    productId: number | null;
    name: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    max: number | null;
}

const SERVICE_TYPES = ['Moy almashtirish', "To'liq servis", 'Filtr almashtirish', 'Antifriz almashtirish', 'Diagnostika', 'Servis'];
const INTERVALS = [5000, 7000, 8000, 10000];
const PAY_FIELDS = [
    ['cash_amount', 'Naqd'],
    ['card_amount', 'Karta'],
    ['click_amount', 'Click'],
    ['payme_amount', 'Payme'],
] as const;
type PayField = (typeof PAY_FIELDS)[number][0];

type Step = 'car' | 'items' | 'pay';

/**
 * Yangi servis (kassa) — saytdagi ServicePos bilan bir xil payload, telefon uchun 3 qadam:
 * mashina va probeg → mahsulotlar → to'lov. Saqlash: service-logs.store.
 */
export default function PosForm({
    vehicles,
    products,
    initialVehicleId,
    lockVehicle = false,
    onAddClient,
    onSaved,
}: {
    vehicles: PosVehicle[];
    products: PosProduct[];
    initialVehicleId?: number | null;
    lockVehicle?: boolean;
    onAddClient?: () => void;
    onSaved: (res: SendResult) => void;
}) {
    const [step, setStep] = useState<Step>('car');
    const [lines, setLines] = useState<Line[]>([]);
    const [info, setInfo] = useState<CarModelInfo | null>(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [vehicleQuery, setVehicleQuery] = useState('');
    const [productQuery, setProductQuery] = useState('');
    const [manual, setManual] = useState({ name: '', price: '' });
    const [localError, setLocalError] = useState<string | null>(null);

    const form = useForm({
        vehicle_id: (initialVehicleId ?? '') as number | '',
        service_date: today(),
        odometer_reading: '',
        next_service_km: 5000,
        avg_daily_km: '40',
        service_type: SERVICE_TYPES[0],
        labor_cost: '',
        discount_amount: '',
        cash_amount: '',
        card_amount: '',
        click_amount: '',
        payme_amount: '',
        is_credit: false,
        due_date: '',
        notes: '',
    });
    const d = form.data;
    const vehicle = vehicles.find((v) => v.id === Number(d.vehicle_id)) ?? null;

    // Mashina tanlanganda: taxminiy probeg, o'rtacha yurish va model tavsiyalari
    useEffect(() => {
        if (!d.vehicle_id) return;
        setLines([]);
        if (vehicle) {
            form.setData((x) => ({
                ...x,
                odometer_reading: vehicle.suggested_odometer_reading ? String(vehicle.suggested_odometer_reading) : x.odometer_reading,
                avg_daily_km: vehicle.avg_monthly_km ? String(Math.round(vehicle.avg_monthly_km / 30)) : x.avg_daily_km,
            }));
        }
        let alive = true;
        json<{ carModelInfo: CarModelInfo | null }>(route('vehicles.car-model-info', d.vehicle_id))
            .then((r) => alive && setInfo(r.carModelInfo))
            .catch(() => alive && setInfo(null));
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [d.vehicle_id]);

    const productsSubtotal = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    const labor = num(d.labor_cost);
    const discount = num(d.discount_amount);
    const total = Math.max(0, productsSubtotal + labor - discount);
    const paid = PAY_FIELDS.reduce((s, [f]) => s + num(d[f]), 0);
    const remaining = Math.max(0, total - paid);
    const overpaid = paid > total + 0.009;

    const branchId = vehicle?.branch_id ?? null;
    const available = useMemo(() => (branchId ? products.filter((p) => !p.branch_id || p.branch_id === branchId) : products), [products, branchId]);
    const foundProducts = useMemo(() => {
        const t = productQuery.trim().toLowerCase();
        return (t ? available.filter((p) => p.name.toLowerCase().includes(t)) : available).slice(0, 30);
    }, [available, productQuery]);
    const foundVehicles = useMemo(() => {
        const t = vehicleQuery.trim().toLowerCase().replace(/\s/g, '');
        return (t ? vehicles.filter((v) => v.label.toLowerCase().replace(/\s/g, '').includes(t)) : vehicles).slice(0, 50);
    }, [vehicles, vehicleQuery]);

    const addProduct = (p: PosProduct, qty = 1) => {
        const stock = num(p.stock_quantity);
        setLines((ls) => {
            const ex = ls.find((l) => l.productId === p.id);
            if (ex) return ls.map((l) => (l.productId === p.id ? { ...l, quantity: Math.min(stock, +(l.quantity + qty).toFixed(2)) } : l));
            return [...ls, { key: `p${p.id}`, productId: p.id, name: p.name, unit: p.unit, quantity: Math.min(stock, qty), unitPrice: num(p.selling_price), max: stock }];
        });
        setProductQuery('');
    };

    const addManual = () => {
        if (!manual.name.trim()) return;
        setLines((ls) => [...ls, { key: `m${Date.now()}`, productId: null, name: manual.name.trim(), unit: '', quantity: 1, unitPrice: num(manual.price), max: null }]);
        setManual({ name: '', price: '' });
    };

    const updateLine = (key: string, patch: Partial<Line>) =>
        setLines((ls) =>
            ls.map((l) => {
                if (l.key !== key) return l;
                const n = { ...l, ...patch };
                if (n.max !== null && n.quantity > n.max) n.quantity = n.max;
                if (n.quantity < 0) n.quantity = 0;
                return n;
            }),
        );

    const fillRemaining = (f: PayField) => form.set(f, String(Math.max(0, total - (paid - num(d[f])))));

    const goItems = () => {
        setLocalError(null);
        if (!d.vehicle_id) return setLocalError('Mashinani tanlang');
        if (!d.odometer_reading) return setLocalError('Probegni kiriting');
        setStep('items');
    };

    const submit = async () => {
        setLocalError(null);
        if (lines.length === 0 && labor <= 0) return setLocalError("Kamida bitta mahsulot yoki ish haqi kiriting");
        if (lines.some((l) => l.quantity <= 0)) return setLocalError("Miqdori 0 bo'lgan qatorlarni o'chiring");
        if (overpaid) return setLocalError("To'langan summa jami summadan oshib ketdi");

        const dailyKm = Math.max(num(d.avg_daily_km), 1);
        const res = await form.submit('post', route('service-logs.store'), {
            vehicle_id: d.vehicle_id,
            service_date: d.service_date,
            odometer_reading: num(d.odometer_reading),
            next_service_km: d.next_service_km,
            avg_monthly_km: Math.round(dailyKm * 30),
            service_type: d.service_type,
            labor_cost: labor,
            discount_amount: discount,
            notes: d.notes,
            products: lines.filter((l) => l.productId).map((l) => ({ id: l.productId, quantity: l.quantity, unit_price: l.unitPrice })),
            manual_items: lines.filter((l) => !l.productId).map((l) => ({ name: l.name, quantity: l.quantity, unit_price: l.unitPrice })),
            cash_amount: num(d.cash_amount),
            card_amount: num(d.card_amount),
            click_amount: num(d.click_amount),
            payme_amount: num(d.payme_amount),
            is_credit: d.is_credit,
            due_date: d.is_credit && d.due_date ? d.due_date : null,
        });
        if (res?.ok) onSaved(res);
        else if (res && Object.keys(res.errors).some((k) => ['vehicle_id', 'odometer_reading', 'service_date', 'next_service_km'].includes(k))) setStep('car');
    };

    const errorBox = localError && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">{localError}</p>;

    return (
        <div className="space-y-4">
            <Segmented<Step>
                value={step}
                onChange={(s) => (s === 'car' ? setStep(s) : goItems())}
                options={[
                    ['car', '1. Mashina'],
                    ['items', `2. Mahsulot${lines.length ? ` (${lines.length})` : ''}`],
                    ['pay', "3. To'lov"],
                ]}
            />

            {step === 'car' && (
                <>
                    <Section title="Mashina">
                        {vehicle ? (
                            <Row title={vehicle.label} subtitle={lockVehicle ? undefined : "O'zgartirish uchun bosing"} onClick={lockVehicle ? undefined : () => setPickerOpen(true)} />
                        ) : (
                            <Row title="Mashinani tanlang" subtitle="Davlat raqami yoki mijoz ismi bo'yicha" onClick={() => setPickerOpen(true)} />
                        )}
                    </Section>

                    <div className="space-y-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
                        <Field label="Hozirgi probeg (km)" required error={form.errors.odometer_reading}>
                            <Input inputMode="numeric" value={d.odometer_reading} onChange={(e) => form.set('odometer_reading', e.target.value.replace(/\D/g, ''))} placeholder="Masalan 125000" />
                        </Field>
                        <Field label="Xizmat turi" error={form.errors.service_type}>
                            <div className="flex flex-wrap gap-2">
                                {SERVICE_TYPES.map((t) => (
                                    <Chip key={t} active={d.service_type === t} onClick={() => form.set('service_type', t)}>
                                        {t}
                                    </Chip>
                                ))}
                            </div>
                        </Field>
                        <Field label="Keyingi servisgacha" error={form.errors.next_service_km}>
                            <div className="flex flex-wrap gap-2">
                                {INTERVALS.map((km) => (
                                    <Chip key={km} active={d.next_service_km === km} onClick={() => form.set('next_service_km', km)}>
                                        {formatKm(km)}
                                    </Chip>
                                ))}
                            </div>
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Kuniga ~km">
                                <Input inputMode="numeric" value={d.avg_daily_km} onChange={(e) => form.set('avg_daily_km', e.target.value.replace(/\D/g, ''))} />
                            </Field>
                            <Field label="Sana" error={form.errors.service_date}>
                                <Input type="date" value={d.service_date} onChange={(e) => form.set('service_date', e.target.value)} />
                            </Field>
                        </div>
                        {d.odometer_reading && (
                            <p className="text-xs text-slate-500">
                                Keyingi servis: <b>{formatKm(num(d.odometer_reading) + d.next_service_km)}</b> da. Eslatma avtomatik yuboriladi.
                            </p>
                        )}
                    </div>
                    {errorBox}
                    <Button onClick={goItems}>Davom etish</Button>
                </>
            )}

            {step === 'items' && (
                <>
                    {info && (info.oil_capacity_liters || info.recommended_products.length > 0) && (
                        <Section title="Bu model uchun tavsiya">
                            {info.oil_capacity_liters && <Row icon={<Sparkles className="size-4" />} title={`Moy hajmi: ${formatNumber(info.oil_capacity_liters, 2)} L`} />}
                            {info.recommended_products.map((p) => (
                                <Row key={p.id} title={p.name} subtitle={`${formatQty(p.quantity, p.unit)} · ${formatMoney(p.selling_price)}`} right={<Plus className="size-5 text-amber-600" />} onClick={() => addProduct(p, p.quantity)} />
                            ))}
                        </Section>
                    )}

                    {lines.length > 0 && (
                        <Section title="Savat">
                            {lines.map((l) => (
                                <div key={l.key} className="space-y-2 px-4 py-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-[15px] font-medium">{l.name}</p>
                                            {l.max !== null && <p className="text-xs text-slate-500">Omborda: {formatQty(l.max, l.unit)}</p>}
                                            {!l.productId && <Badge>Qo'lda</Badge>}
                                        </div>
                                        <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="p-1 text-slate-400" aria-label="O'chirish">
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Stepper value={l.quantity} onChange={(q) => updateLine(l.key, { quantity: q })} />
                                        <span className="text-xs text-slate-400">×</span>
                                        <Input
                                            inputMode="decimal"
                                            className="py-2"
                                            value={l.unitPrice ? String(l.unitPrice) : ''}
                                            onChange={(e) => updateLine(l.key, { unitPrice: num(e.target.value) })}
                                            placeholder="Narx"
                                        />
                                    </div>
                                    <p className="text-right text-sm font-semibold [font-variant-numeric:tabular-nums]">{formatMoney(l.quantity * l.unitPrice)}</p>
                                </div>
                            ))}
                        </Section>
                    )}

                    <div className="space-y-2">
                        <SearchBar value={productQuery} onChange={setProductQuery} placeholder="Mahsulot qidirish…" delay={0} />
                        <Section>
                            {foundProducts.length === 0 && <Row title="Mahsulot topilmadi" subtitle="Ombordagi faol mahsulotlar ko'rsatiladi" />}
                            {foundProducts.map((p) => (
                                <Row
                                    key={p.id}
                                    title={p.name}
                                    subtitle={`Omborda: ${formatQty(p.stock_quantity, p.unit)}`}
                                    right={formatMoney(p.selling_price)}
                                    onClick={num(p.stock_quantity) > 0 ? () => addProduct(p) : undefined}
                                />
                            ))}
                        </Section>
                    </div>

                    <Section title="Qo'lda qo'shish (ombordan emas)">
                        <div className="flex gap-2 p-3">
                            <Input className="flex-[2]" value={manual.name} onChange={(e) => setManual((m) => ({ ...m, name: e.target.value }))} placeholder="Nomi" />
                            <Input className="flex-1" inputMode="decimal" value={manual.price} onChange={(e) => setManual((m) => ({ ...m, price: e.target.value }))} placeholder="Narx" />
                            <button type="button" onClick={addManual} className="shrink-0 rounded-xl bg-amber-500 px-3 text-slate-950" aria-label="Qo'shish">
                                <Plus className="size-5" />
                            </button>
                        </div>
                    </Section>

                    <div className="flex items-center justify-between px-1 text-sm">
                        <span className="text-slate-500">Mahsulotlar</span>
                        <b className="[font-variant-numeric:tabular-nums]">{formatMoney(productsSubtotal)}</b>
                    </div>
                    <Button onClick={() => setStep('pay')}>Davom etish</Button>
                </>
            )}

            {step === 'pay' && (
                <>
                    <div className="space-y-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Ish haqi" error={form.errors.labor_cost}>
                                <Input inputMode="decimal" value={d.labor_cost} onChange={(e) => form.set('labor_cost', e.target.value)} placeholder="0" />
                            </Field>
                            <Field label="Chegirma" error={form.errors.discount_amount}>
                                <Input inputMode="decimal" value={d.discount_amount} onChange={(e) => form.set('discount_amount', e.target.value)} placeholder="0" />
                            </Field>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Jami</span>
                                <b className="text-lg [font-variant-numeric:tabular-nums]">{formatMoney(total)}</b>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">To'landi</span>
                                <span className="[font-variant-numeric:tabular-nums]">{formatMoney(paid)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Qoldiq (qarz)</span>
                                <span className={cx('[font-variant-numeric:tabular-nums] font-semibold', remaining > 0 && 'text-red-600')}>{formatMoney(remaining)}</span>
                            </div>
                        </div>
                        {PAY_FIELDS.map(([f, label]) => (
                            <Field key={f} label={label} error={form.errors[f]}>
                                <div className="flex gap-2">
                                    <Input inputMode="decimal" value={d[f]} onChange={(e) => form.set(f, e.target.value)} placeholder="0" />
                                    <button type="button" onClick={() => fillRemaining(f)} className="shrink-0 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                        Hammasi
                                    </button>
                                </div>
                            </Field>
                        ))}
                        <Toggle label="Nasiyaga" hint="Qoldiq qarz sifatida yoziladi" checked={d.is_credit} onChange={(v) => form.set('is_credit', v)} />
                        {d.is_credit && (
                            <Field label="To'lov muddati" error={form.errors.due_date}>
                                <Input type="date" value={d.due_date} onChange={(e) => form.set('due_date', e.target.value)} />
                            </Field>
                        )}
                        <Field label="Izoh">
                            <Textarea value={d.notes} onChange={(e) => form.set('notes', e.target.value)} rows={2} />
                        </Field>
                    </div>
                    {errorBox}
                    {overpaid && <p className="text-sm text-red-600">To'langan summa jami summadan oshib ketdi</p>}
                    <Button onClick={submit} loading={form.processing}>
                        Saqlash · {formatMoney(total)}
                    </Button>
                </>
            )}

            <Sheet open={pickerOpen} onClose={() => setPickerOpen(false)} title="Mashinani tanlang">
                <div className="space-y-3">
                    <SearchBar value={vehicleQuery} onChange={setVehicleQuery} placeholder="Raqam yoki mijoz…" delay={0} />
                    {onAddClient && (
                        <Button variant="secondary" icon={<UserPlus className="size-4" />} onClick={() => (setPickerOpen(false), onAddClient())}>
                            Yangi mijoz va mashina
                        </Button>
                    )}
                    <Section>
                        {foundVehicles.length === 0 && <Row title="Topilmadi" />}
                        {foundVehicles.map((v) => (
                            <Row key={v.id} title={v.label} onClick={() => (form.set('vehicle_id', v.id), setPickerOpen(false))} />
                        ))}
                    </Section>
                </div>
            </Sheet>
        </div>
    );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cx(
                'rounded-full px-3 py-1.5 text-sm font-medium transition',
                active ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
            )}
        >
            {children}
        </button>
    );
}

function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
    return (
        <div className="flex shrink-0 items-center rounded-xl bg-slate-100 dark:bg-slate-800">
            <button type="button" className="p-2.5" onClick={() => onChange(+(value - 1).toFixed(2))} aria-label="Kamaytirish">
                <Minus className="size-4" />
            </button>
            <input
                inputMode="decimal"
                className="w-12 border-0 bg-transparent p-0 text-center text-sm font-semibold focus:ring-0"
                value={String(value)}
                onChange={(e) => onChange(num(e.target.value))}
            />
            <button type="button" className="p-2.5" onClick={() => onChange(+(value + 1).toFixed(2))} aria-label="Ko'paytirish">
                <Plus className="size-4" />
            </button>
        </div>
    );
}
