import { useForm } from '@inertiajs/react';
import axios from 'axios';
import { BellRing, Droplets, Minus, PackagePlus, Plus, Search, Snowflake, Sparkles, Trash2, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, Checkbox, cx, Field, Input, Select, Textarea } from '@/Components/ui';
import { formatDate, formatKm, formatMoney, formatNumber, formatQty, num, today } from '@/lib/format';
import type { Num } from '@/types';

export interface PosProduct {
    id: number;
    name: string;
    unit: string;
    selling_price: Num;
    stock_quantity: Num;
    branch_id?: number | null;
}

export interface CarModelInfo {
    oil_capacity_liters: Num | null;
    antifreeze_capacity_min_liters: Num | null;
    antifreeze_capacity_max_liters: Num | null;
    recommended_products: (PosProduct & { quantity: number })[];
}

export interface PosVehicleOption {
    id: number;
    label: string;
    avg_monthly_km: number | null;
    suggested_odometer_reading: number | null;
    branch_id: number | null;
}

interface CartLine {
    key: string;
    productId: number | null; // null = qo'lda kiritilgan (ombordan emas)
    name: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    maxQuantity: number | null;
}

const SERVICE_TYPES = ['Moy almashtirish', "To'liq servis", 'Filtr almashtirish', 'Antifriz almashtirish', 'Diagnostika', 'Servis'];
const INTERVALS = [5000, 7000, 8000, 10000];
const REMINDER_OFFSETS = [30, 14, 7];

const addDays = (date: string, days: number) => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + days);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Kassa / servis yozuvi: probeg → mahsulotlar (FIFO ombordan) → ish haqi, chegirma → to'lov va nasiya.
 * Saqlash: service-logs.store (eslatmalar 30/14/7 kun oldinga avtomatik quriladi).
 */
export default function ServicePos({
    vehicleId,
    vehicles,
    products,
    carModelInfo: initialInfo = null,
    suggestedOdometer = null,
    avgMonthlyKm = null,
    onCancel,
}: {
    vehicleId?: number | null;
    vehicles?: PosVehicleOption[];
    products: PosProduct[];
    carModelInfo?: CarModelInfo | null;
    suggestedOdometer?: number | null;
    avgMonthlyKm?: number | null;
    onCancel?: () => void;
}) {
    const form = useForm({
        vehicle_id: vehicleId ?? ('' as number | ''),
        service_date: today(),
        odometer_reading: suggestedOdometer ? String(suggestedOdometer) : '',
        next_service_km: 5000,
        avg_daily_km: avgMonthlyKm ? String(Math.round(avgMonthlyKm / 30)) : '40',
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

    const [cart, setCart] = useState<CartLine[]>([]);
    const [info, setInfo] = useState<CarModelInfo | null>(initialInfo);
    const [query, setQuery] = useState('');
    const [manualName, setManualName] = useState('');
    const [manualPrice, setManualPrice] = useState('');
    const [clientError, setClientError] = useState<string | null>(null);

    // ServiceLogs/Create: avtomobil tanlanganda tavsiyalar va taxminiy probegni yuklaymiz
    useEffect(() => {
        if (!vehicles || !form.data.vehicle_id) return;
        setCart([]); // boshqa avtomobil (filial) — oldingi savat amal qilmaydi
        const option = vehicles.find((v) => v.id === Number(form.data.vehicle_id));
        if (option) {
            form.setData((data) => ({
                ...data,
                odometer_reading: option.suggested_odometer_reading ? String(option.suggested_odometer_reading) : data.odometer_reading,
                avg_daily_km: option.avg_monthly_km ? String(Math.round(option.avg_monthly_km / 30)) : data.avg_daily_km,
            }));
        }
        let cancelled = false;
        axios
            .get<{ carModelInfo: CarModelInfo | null }>(route('vehicles.car-model-info', form.data.vehicle_id))
            .then(({ data }) => !cancelled && setInfo(data.carModelInfo))
            .catch(() => !cancelled && setInfo(null));
        return () => {
            cancelled = true;
        };
    }, [form.data.vehicle_id]);

    const productsSubtotal = cart.filter((l) => l.productId).reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    const manualSubtotal = cart.filter((l) => !l.productId).reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    const labor = num(form.data.labor_cost);
    const discount = num(form.data.discount_amount);
    const total = Math.max(0, productsSubtotal + manualSubtotal + labor - discount);
    const paid = num(form.data.cash_amount) + num(form.data.card_amount) + num(form.data.click_amount) + num(form.data.payme_amount);
    const remaining = Math.max(0, total - paid);
    const overpaid = paid > total + 0.009;

    const odometer = num(form.data.odometer_reading);
    const dailyKm = Math.max(num(form.data.avg_daily_km), 1);
    const daysUntilNext = Math.max(15, Math.round(form.data.next_service_km / dailyKm));
    const nextServiceDate = addDays(form.data.service_date || today(), daysUntilNext);

    // Faqat avtomobil filiali omboridagi mahsulotlar (Vehicles/Show'da server o'zi filtrlab beradi)
    const saleBranchId = vehicles?.find((v) => v.id === Number(form.data.vehicle_id))?.branch_id ?? null;
    const filteredProducts = useMemo(() => {
        const term = query.trim().toLowerCase();
        const available = saleBranchId ? products.filter((p) => !p.branch_id || p.branch_id === saleBranchId) : products;
        if (!term) return available.slice(0, 8);
        return available.filter((p) => p.name.toLowerCase().includes(term)).slice(0, 12);
    }, [products, query, saleBranchId]);

    const addProduct = (product: PosProduct, quantity = 1) => {
        setClientError(null);
        const stock = num(product.stock_quantity);
        setCart((lines) => {
            const existing = lines.find((l) => l.productId === product.id);
            if (existing) {
                return lines.map((l) => (l.productId === product.id ? { ...l, quantity: Math.min(stock, +(l.quantity + quantity).toFixed(2)) } : l));
            }
            return [
                ...lines,
                {
                    key: `p${product.id}`,
                    productId: product.id,
                    name: product.name,
                    unit: product.unit,
                    quantity: Math.min(stock, quantity),
                    unitPrice: num(product.selling_price),
                    maxQuantity: stock,
                },
            ];
        });
        setQuery('');
    };

    const addManual = () => {
        if (!manualName.trim()) return;
        setCart((lines) => [
            ...lines,
            { key: `m${Date.now()}`, productId: null, name: manualName.trim(), unit: '', quantity: 1, unitPrice: num(manualPrice), maxQuantity: null },
        ]);
        setManualName('');
        setManualPrice('');
    };

    const updateLine = (key: string, patch: Partial<CartLine>) =>
        setCart((lines) =>
            lines.map((l) => {
                if (l.key !== key) return l;
                const next = { ...l, ...patch };
                if (next.maxQuantity !== null && next.quantity > next.maxQuantity) next.quantity = next.maxQuantity;
                if (next.quantity < 0) next.quantity = 0;
                return next;
            }),
        );

    const fillRemaining = (field: 'cash_amount' | 'card_amount' | 'click_amount' | 'payme_amount') => {
        const others = paid - num(form.data[field]);
        form.setData(field, String(Math.max(0, total - others)));
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setClientError(null);

        if (!form.data.vehicle_id) return setClientError('Avtomobilni tanlang');
        if (!form.data.odometer_reading) return setClientError('Probegni kiriting');
        if (cart.length === 0 && labor <= 0) return setClientError("Kamida bitta mahsulot yoki xizmat qo'shing");
        if (cart.some((l) => l.quantity <= 0)) return setClientError("Miqdori 0 bo'lgan qatorlarni o'chiring");
        if (overpaid) return setClientError("To'langan summa jami summadan oshib ketdi");

        form.transform((data) => ({
            vehicle_id: data.vehicle_id,
            service_date: data.service_date,
            odometer_reading: num(data.odometer_reading),
            next_service_km: data.next_service_km,
            avg_monthly_km: Math.round(dailyKm * 30),
            service_type: data.service_type,
            labor_cost: labor,
            discount_amount: discount,
            notes: data.notes,
            products: cart.filter((l) => l.productId).map((l) => ({ id: l.productId, quantity: l.quantity, unit_price: l.unitPrice })),
            manual_items: cart.filter((l) => !l.productId).map((l) => ({ name: l.name, quantity: l.quantity, unit_price: l.unitPrice })),
            cash_amount: num(data.cash_amount),
            card_amount: num(data.card_amount),
            click_amount: num(data.click_amount),
            payme_amount: num(data.payme_amount),
            is_credit: data.is_credit,
            due_date: data.is_credit && data.due_date ? data.due_date : null,
        }));
        form.post(route('service-logs.store'), { preserveScroll: true });
    };

    const serverError = (form.errors as Record<string, string>).error;
    const otherErrors = Object.entries(form.errors).filter(([key]) => key !== 'error');

    return (
        <form onSubmit={submit} className="space-y-5">
            {(clientError || serverError || otherErrors.length > 0) && (
                <Alert tone="red">
                    {clientError || serverError}
                    {otherErrors.length > 0 && (
                        <ul className="mt-1 list-inside list-disc text-xs">
                            {otherErrors.map(([key, message]) => (
                                <li key={key}>{message}</li>
                            ))}
                        </ul>
                    )}
                </Alert>
            )}

            {/* 1. Avtomobil va probeg */}
            <Card padded className="space-y-4">
                <SectionTitle n={1} title="Avtomobil, probeg va servis oralig'i" />
                {vehicles && (
                    <Field label="Avtomobil" required>
                        <Select value={form.data.vehicle_id} onChange={(e) => form.setData('vehicle_id', e.target.value ? Number(e.target.value) : '')}>
                            <option value="">Avtomobilni tanlang</option>
                            {vehicles.map((v) => (
                                <option key={v.id} value={v.id}>
                                    {v.label}
                                </option>
                            ))}
                        </Select>
                    </Field>
                )}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Sana" error={form.errors.service_date}>
                        <Input type="date" value={form.data.service_date} onChange={(e) => form.setData('service_date', e.target.value)} required />
                    </Field>
                    <Field label="Hozirgi probeg (km)" error={form.errors.odometer_reading} required>
                        <Input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            value={form.data.odometer_reading}
                            onChange={(e) => form.setData('odometer_reading', e.target.value)}
                            className="font-mono font-bold"
                            required
                        />
                    </Field>
                    <Field label="Kunlik yurish (km)" hint="Keyingi servis sanasini taxminlash uchun">
                        <Input type="number" min={1} value={form.data.avg_daily_km} onChange={(e) => form.setData('avg_daily_km', e.target.value)} />
                    </Field>
                    <Field label="Servis turi">
                        <Select value={form.data.service_type} onChange={(e) => form.setData('service_type', e.target.value)}>
                            {SERVICE_TYPES.map((type) => (
                                <option key={type}>{type}</option>
                            ))}
                        </Select>
                    </Field>
                </div>

                <div>
                    <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">Keyingi servisgacha oraliq</div>
                    <div className="flex flex-wrap items-center gap-2">
                        {INTERVALS.map((interval) => (
                            <button
                                key={interval}
                                type="button"
                                onClick={() => form.setData('next_service_km', interval)}
                                className={cx(
                                    'rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition-colors',
                                    form.data.next_service_km === interval
                                        ? 'border-amber-500 bg-amber-500 text-slate-950'
                                        : 'border-slate-300 bg-white hover:border-amber-500 dark:border-slate-700 dark:bg-slate-950',
                                )}
                            >
                                {formatNumber(interval)} km
                            </button>
                        ))}
                        <Input
                            type="number"
                            min={1000}
                            max={50000}
                            step={500}
                            value={form.data.next_service_km}
                            onChange={(e) => form.setData('next_service_km', Number(e.target.value))}
                            className="w-28 font-mono"
                            aria-label="Boshqa oraliq"
                        />
                    </div>
                </div>

                <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3 dark:bg-slate-950">
                    <div>
                        <div className="text-slate-500">Keyingi servis probegi</div>
                        <div className="mt-0.5 font-mono text-base font-bold text-amber-600 dark:text-amber-400">{odometer ? formatKm(odometer + form.data.next_service_km) : '—'}</div>
                    </div>
                    <div>
                        <div className="text-slate-500">Taxminiy sana (~{daysUntilNext} kun)</div>
                        <div className="mt-0.5 font-mono text-base font-bold">{formatDate(nextServiceDate)}</div>
                    </div>
                    <div>
                        <div className="flex items-center gap-1 text-slate-500">
                            <BellRing className="size-3.5" /> Telegram eslatmalar
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                            {REMINDER_OFFSETS.map((offset) => {
                                const date = addDays(nextServiceDate, -offset);
                                const past = date <= today();
                                return (
                                    <Badge key={offset} tone={past ? 'slate' : 'sky'} className={past ? 'line-through opacity-60' : undefined}>
                                        {offset} kun: {formatDate(date)}
                                    </Badge>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </Card>

            {/* 2. Mahsulotlar */}
            <Card padded className="space-y-4">
                <SectionTitle n={2} title="Mahsulotlar va xizmatlar" />

                {info && (info.oil_capacity_liters || info.antifreeze_capacity_min_liters || info.recommended_products.length > 0) && (
                    <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                            <Sparkles className="size-4" /> Ushbu model uchun tavsiyalar
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                            {info.oil_capacity_liters && (
                                <Badge tone="amber">
                                    <Droplets className="size-3" /> Motor moyi: {formatNumber(info.oil_capacity_liters, 2)} L
                                </Badge>
                            )}
                            {(info.antifreeze_capacity_min_liters || info.antifreeze_capacity_max_liters) && (
                                <Badge tone="sky">
                                    <Snowflake className="size-3" /> Antifriz: {formatNumber(info.antifreeze_capacity_min_liters, 2)}–{formatNumber(info.antifreeze_capacity_max_liters, 2)} L
                                </Badge>
                            )}
                        </div>
                        {info.recommended_products.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {info.recommended_products.map((product) => (
                                    <button
                                        key={product.id}
                                        type="button"
                                        onClick={() => addProduct(product, product.quantity)}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:hover:bg-amber-950/40"
                                    >
                                        <Plus className="size-3.5 text-amber-600" />
                                        {product.name} · {formatQty(product.quantity, product.unit)}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                <div className="grid gap-4 lg:grid-cols-2">
                    <div>
                        <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">Ombordan qo'shish</div>
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-slate-400" />
                            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Mahsulot nomi…" className="pl-9" />
                        </div>
                        <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
                            {filteredProducts.length === 0 ? (
                                <div className="p-3 text-center text-xs text-slate-500">Omborda mos mahsulot yo'q</div>
                            ) : (
                                filteredProducts.map((product) => (
                                    <button
                                        key={product.id}
                                        type="button"
                                        onClick={() => addProduct(product)}
                                        className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 text-left text-xs last:border-0 hover:bg-amber-50 dark:border-slate-800 dark:hover:bg-slate-800"
                                    >
                                        <span className="min-w-0">
                                            <span className="block truncate font-semibold text-slate-900 dark:text-white">{product.name}</span>
                                            <span className="text-slate-500">Qoldiq: {formatQty(product.stock_quantity, product.unit)}</span>
                                        </span>
                                        <span className="shrink-0 font-mono font-bold">{formatMoney(product.selling_price)}</span>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                    <div>
                        <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">Qo'lda kiritish (ombordan emas)</div>
                        <div className="flex gap-2">
                            <Input value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder="Masalan: Dvigatel yuvish" />
                            <Input type="number" min={0} value={manualPrice} onChange={(e) => setManualPrice(e.target.value)} placeholder="Narx" className="w-32" />
                            <Button variant="dark" onClick={addManual} disabled={!manualName.trim()} icon={<PackagePlus className="size-4" />} aria-label="Qo'shish" />
                        </div>
                        <p className="mt-2 text-xs text-slate-500">Qo'lda kiritilgan qatorlar ombor qoldig'iga ta'sir qilmaydi.</p>
                    </div>
                </div>

                {cart.length > 0 && (
                    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 text-left text-[11px] text-slate-500 uppercase dark:bg-slate-950">
                                <tr>
                                    <th className="px-3 py-2">Nomi</th>
                                    <th className="px-3 py-2">Miqdor</th>
                                    <th className="px-3 py-2 text-right">Narx</th>
                                    <th className="px-3 py-2 text-right">Jami</th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody>
                                {cart.map((line) => (
                                    <tr key={line.key} className="border-t border-slate-100 dark:border-slate-800">
                                        <td className="px-3 py-2">
                                            <div className="font-semibold text-slate-900 dark:text-white">{line.name}</div>
                                            {line.productId ? (
                                                <div className="text-[11px] text-slate-500">Omborda: {formatQty(line.maxQuantity, line.unit)}</div>
                                            ) : (
                                                <Badge className="mt-0.5">Qo'lda</Badge>
                                            )}
                                        </td>
                                        <td className="px-3 py-2">
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => updateLine(line.key, { quantity: +(line.quantity - 1).toFixed(2) })}
                                                    className="rounded border border-slate-300 p-1 dark:border-slate-700"
                                                    aria-label="Kamaytirish"
                                                >
                                                    <Minus className="size-3" />
                                                </button>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    step="0.01"
                                                    value={line.quantity}
                                                    onChange={(e) => updateLine(line.key, { quantity: num(e.target.value) })}
                                                    className="h-7 w-16 rounded border border-slate-300 bg-white px-1.5 text-center font-mono dark:border-slate-700 dark:bg-slate-950"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => updateLine(line.key, { quantity: +(line.quantity + 1).toFixed(2) })}
                                                    className="rounded border border-slate-300 p-1 dark:border-slate-700"
                                                    aria-label="Ko'paytirish"
                                                >
                                                    <Plus className="size-3" />
                                                </button>
                                                <span className="text-slate-500">{line.unit}</span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <input
                                                type="number"
                                                min={0}
                                                value={line.unitPrice}
                                                onChange={(e) => updateLine(line.key, { unitPrice: num(e.target.value) })}
                                                className="h-7 w-28 rounded border border-slate-300 bg-white px-1.5 text-right font-mono dark:border-slate-700 dark:bg-slate-950"
                                            />
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono font-bold whitespace-nowrap">{formatMoney(line.quantity * line.unitPrice)}</td>
                                        <td className="px-3 py-2 text-right">
                                            <button
                                                type="button"
                                                onClick={() => setCart((lines) => lines.filter((l) => l.key !== line.key))}
                                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                                aria-label="O'chirish"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* 3. To'lov */}
            <Card padded className="space-y-4">
                <SectionTitle n={3} title="Ish haqi, chegirma va to'lov" />
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Usta ish haqi (so'm)" error={form.errors.labor_cost}>
                        <Input type="number" min={0} value={form.data.labor_cost} onChange={(e) => form.setData('labor_cost', e.target.value)} placeholder="0" className="font-mono" />
                    </Field>
                    <Field label="Chegirma (so'm)" error={form.errors.discount_amount}>
                        <Input type="number" min={0} value={form.data.discount_amount} onChange={(e) => form.setData('discount_amount', e.target.value)} placeholder="0" className="font-mono" />
                    </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                        [
                            ['cash_amount', 'Naqd'],
                            ['card_amount', 'Karta / Terminal'],
                            ['click_amount', 'Click'],
                            ['payme_amount', 'Payme'],
                        ] as const
                    ).map(([field, label]) => (
                        <Field key={field} label={label} error={form.errors[field]}>
                            <div className="flex gap-1">
                                <Input type="number" min={0} value={form.data[field]} onChange={(e) => form.setData(field, e.target.value)} placeholder="0" className="font-mono" />
                                <button
                                    type="button"
                                    onClick={() => fillRemaining(field)}
                                    className="shrink-0 rounded-lg border border-slate-300 px-2 text-[11px] font-bold text-slate-600 hover:border-amber-500 dark:border-slate-700 dark:text-slate-300"
                                    title="Qolgan summani shu usulga yozish"
                                >
                                    To'liq
                                </button>
                            </div>
                        </Field>
                    ))}
                </div>

                <div className="flex flex-wrap items-end gap-4">
                    <Checkbox label="Qolgan summa nasiyaga yozilsin" checked={form.data.is_credit} onChange={(e) => form.setData('is_credit', e.target.checked)} />
                    {form.data.is_credit && (
                        <Field label="Nasiya muddati" error={form.errors.due_date}>
                            <Input type="date" min={form.data.service_date} value={form.data.due_date} onChange={(e) => form.setData('due_date', e.target.value)} />
                        </Field>
                    )}
                </div>

                <Field label="Izoh">
                    <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} rows={2} placeholder="Masalan: keyingi safar havo filtrini almashtirish kerak" />
                </Field>
            </Card>

            {/* Yakuniy chek */}
            <div className="sticky bottom-0 z-10 -mx-1 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
                        <Summary label="Mahsulot + xizmat" value={formatMoney(productsSubtotal + manualSubtotal)} />
                        <Summary label="Ish haqi − chegirma" value={formatMoney(labor - discount)} />
                        <Summary label="To'landi" value={formatMoney(paid)} tone={overpaid ? 'text-red-600' : 'text-emerald-600'} />
                        <Summary label={form.data.is_credit ? 'Nasiyaga' : 'Qoldiq'} value={formatMoney(remaining)} tone={remaining > 0 ? 'text-amber-600' : undefined} />
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="text-right">
                            <div className="text-[11px] text-slate-500">Jami</div>
                            <div className="font-mono text-xl font-bold text-slate-900 dark:text-white">{formatMoney(total)}</div>
                        </div>
                        {onCancel && (
                            <Button variant="secondary" onClick={onCancel}>
                                Bekor
                            </Button>
                        )}
                        <Button type="submit" loading={form.processing} icon={<Wallet className="size-4" />}>
                            Savdoni saqlash
                        </Button>
                    </div>
                </div>
            </div>
        </form>
    );
}

function SectionTitle({ n, title }: { n: number; title: string }) {
    return (
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <span className="flex size-6 items-center justify-center rounded-full bg-slate-900 text-[11px] text-white dark:bg-amber-500 dark:text-slate-950">{n}</span>
            {title}
        </h3>
    );
}

function Summary({ label, value, tone }: { label: string; value: string; tone?: string }) {
    return (
        <div>
            <div className="text-slate-500">{label}</div>
            <div className={cx('font-mono font-bold', tone)}>{value}</div>
        </div>
    );
}
