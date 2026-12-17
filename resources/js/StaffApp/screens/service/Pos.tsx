import { Check, ChevronLeft, ChevronRight, Droplet, Plus, Snowflake, Trash2, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatKm, formatMoney, formatNumber, num, today } from '@/lib/format';
import type { Num } from '@/types';
import { useForm } from '../../lib/hooks';
import { json, type SendResult } from '../../lib/http';
import { haptic } from '../../lib/telegram';
import { Badge, Button, cx, Field, Input, Row, SearchBar, Section, Segmented, Sheet, Textarea, Toggle } from '../../ui';

export interface PosProduct {
    id: number;
    name: string;
    unit: string;
    selling_price: Num;
    stock_quantity: Num;
    branch_id?: number | null;
    category_id?: number | null;
    viscosity?: string | null;
}

export interface PosCategory {
    id: number;
    name: string;
}

export interface PosVehicle {
    id: number;
    label: string;
    avg_monthly_km: number | null;
    suggested_odometer_reading: number | null;
    /** Oxirgi haqiqiy servisdagi probeg — "faqat savdo"da shu yuboriladi */
    last_odometer_reading?: number | null;
    branch_id: number | null;
    /** Mijozning yig'ilgan cashback balansi */
    cashback_balance?: Num;
    /** Kompaniya cashback foizi — "Chegirma" yoqilsa shu foiz darhol ayiriladi */
    cashback_percent?: Num;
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
    /** Odatiy narx — qatorning jami qo'lda o'zgartirilmagan holatdagi narx */
    basePrice: number;
    /** Qatorning qo'lda yozilgan jami summasi (undefined — odatiy narx bo'yicha) */
    totalInput?: string;
    max: number | null;
    stock?: number;
}

const INTERVALS = [5000, 6000, 7000, 8000, 10000];
const INTERVAL_ERROR = "Keyingi servisgacha 0 (faqat savdo) yoki 1 000 – 50 000 km bo'lsin";
const PAY_FIELDS = [
    ['cash_amount', 'Naqd'],
    ['card_amount', 'Karta'],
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
    categories = [],
    initialVehicleId,
    lockVehicle = false,
    onAddClient,
    onSaved,
}: {
    vehicles: PosVehicle[];
    products: PosProduct[];
    categories?: PosCategory[];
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
    const [openCat, setOpenCat] = useState<number | null>(null);
    const [showAll, setShowAll] = useState(false);
    const [manualOpen, setManualOpen] = useState(false);
    const [allCats, setAllCats] = useState(false);
    const [visc, setVisc] = useState<string | null>(null);
    const [manual, setManual] = useState({ name: '', price: '' });
    const [localError, setLocalError] = useState<string | null>(null);

    const form = useForm({
        vehicle_id: (initialVehicleId ?? '') as number | '',
        service_date: today(),
        odometer_reading: '',
        next_service_km: 5000,
        avg_daily_km: '40',
        // Odatiy: chegirma darhol beriladi. Yoqilsa — to'liq narx, foiz cashback sifatida yig'iladi
        collect_cashback: false,
        cashback_on: false,
        cashback_amount: '',
        cash_amount: '',
        card_amount: '',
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
        setOpenCat(null);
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

    // 0 km — "faqat savdo" (masalan dolivka): probeg va eslatmalarga ta'sir qilmaydi
    const saleOnly = d.next_service_km === 0;
    const intervalOk = saleOnly || (d.next_service_km >= 1000 && d.next_service_km <= 50000);

    const productsSubtotal = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    // Chegirma = kompaniyaning cashback foizi, darhol ayiriladi (o'rniga cashback yig'ilmaydi)
    const discountPercent = num(vehicle?.cashback_percent ?? 0);
    const discountOn = discountPercent > 0 && !d.collect_cashback;
    const discount = discountOn ? Math.round((productsSubtotal * discountPercent) / 100) : 0;
    const total = Math.max(0, productsSubtotal - discount);
    const cashbackBalance = num(vehicle?.cashback_balance ?? 0);
    const cashbackUsed = d.cashback_on ? num(d.cashback_amount) : 0;
    const cashbackMax = Math.min(cashbackBalance, total);
    const paid = cashbackUsed + PAY_FIELDS.reduce((s, [f]) => s + num(d[f]), 0);
    const remaining = Math.max(0, total - paid);
    const overpaid = paid > total + 0.009;

    const branchId = vehicle?.branch_id ?? null;
    const available = useMemo(() => (branchId ? products.filter((p) => !p.branch_id || p.branch_id === branchId) : products), [products, branchId]);
    // Mashina modeliga tizimda bog'langan mahsulotlar: id → tavsiya miqdori (litr/dona)
    const linked = useMemo(() => new Map((info?.recommended_products ?? []).map((p) => [p.id, num(p.quantity)])), [info]);
    const foundProducts = useMemo(() => {
        const t = productQuery.trim().toLowerCase();
        return t ? available.filter((p) => p.name.toLowerCase().includes(t)).slice(0, 40) : [];
    }, [available, productQuery]);
    // Kategoriyalar: mos (bog'langan) mahsuloti borlari birinchi
    const catGroups = useMemo(() => {
        const names = new Map(categories.map((c) => [c.id, c.name]));
        const groups = new Map<number, { id: number; name: string; items: PosProduct[]; linked: number }>();
        for (const p of available) {
            const id = p.category_id && names.has(p.category_id) ? p.category_id : 0;
            const g = groups.get(id) ?? { id, name: id ? names.get(id)! : 'Boshqa', items: [], linked: 0 };
            g.items.push(p);
            if (linked.has(p.id)) g.linked++;
            groups.set(id, g);
        }
        return [...groups.values()].sort((a, b) => b.linked - a.linked || (a.id === 0 ? 1 : b.id === 0 ? -1 : a.name.localeCompare(b.name)));
    }, [available, categories, linked]);
    // Asosiy kategoriyalar (motor moyi, antifriz, filtrlar) — qolganlari "Barchasini ko'rish" ortida
    const mainCats = useMemo(() => {
        const main = MAIN_CATEGORIES.flatMap((re) => catGroups.filter((g) => re.test(g.name.toLowerCase())).slice(0, 1));
        return main.length ? main : catGroups;
    }, [catGroups]);
    const currentCat = catGroups.find((g) => g.id === openCat) ?? null;
    // Kategoriya ichidagi ro'yxat: avval mos (bog'langan) mahsulotlar, so'ng yopishqoqlik filtri
    const catBase = useMemo(() => {
        if (!currentCat) return [];
        const mine = currentCat.items.filter((p) => linked.has(p.id));
        return showAll || mine.length === 0 ? currentCat.items : mine;
    }, [currentCat, linked, showAll]);
    const viscosities = useMemo(
        () => [...new Set(catBase.map((p) => p.viscosity).filter((v): v is string => !!v))].sort(compareViscosity),
        [catBase],
    );
    const catItems = useMemo(() => (visc ? catBase.filter((p) => p.viscosity === visc) : catBase).slice(0, 80), [catBase, visc]);
    const inCart = useMemo(() => new Map(lines.filter((l) => l.productId).map((l) => [l.productId!, l])), [lines]);
    const cartByCat = useMemo(() => {
        const m = new Map<number, number>();
        for (const g of catGroups) m.set(g.id, g.items.filter((p) => inCart.has(p.id)).length);
        return m;
    }, [catGroups, inCart]);
    const openCategory = (id: number) => {
        setOpenCat(id);
        setShowAll(false);
        setVisc(null);
    };
    const foundVehicles = useMemo(() => {
        const t = vehicleQuery.trim().toLowerCase().replace(/\s/g, '');
        return (t ? vehicles.filter((v) => v.label.toLowerCase().replace(/\s/g, '').includes(t)) : vehicles).slice(0, 50);
    }, [vehicles, vehicleQuery]);

    const addProduct = (p: PosProduct, qty = linked.get(p.id) || 1) => {
        haptic('success');
        const stock = num(p.stock_quantity);
        setLines((ls) => {
            const ex = ls.find((l) => l.productId === p.id);
            // Hozircha qoldiq hisobga olinmaydi — miqdor ombordagidan oshishi mumkin
            if (ex) return ls;
            return [...ls, { key: `p${p.id}`, productId: p.id, name: p.name, unit: p.unit, quantity: qty, unitPrice: num(p.selling_price), basePrice: num(p.selling_price), max: null, stock }];
        });
    };

    const removeProduct = (id: number) => setLines((ls) => ls.filter((l) => l.productId !== id));

    const addManual = () => {
        if (!manual.name.trim()) return;
        setLines((ls) => [...ls, { key: `m${Date.now()}`, productId: null, name: manual.name.trim(), unit: '', quantity: 1, unitPrice: num(manual.price), basePrice: num(manual.price), max: null }]);
        setManual({ name: '', price: '' });
        haptic('success');
    };

    /** Qatorning jami summasini qo'lda o'zgartirish: narx = summa / miqdor (bo'sh — odatiy narx). */
    const setLineTotal = (key: string, value: string) =>
        setLines((ls) =>
            ls.map((l) => {
                if (l.key !== key) return l;
                const unitPrice = value.trim() === '' || l.quantity <= 0 ? l.basePrice : Math.round((num(value) / l.quantity) * 100) / 100;
                return { ...l, totalInput: value, unitPrice };
            }),
        );

    const updateLine = (key: string, patch: Partial<Line>) =>
        setLines((ls) =>
            ls.map((l) => {
                if (l.key !== key) return l;
                const n = { ...l, ...patch };
                // Miqdor o'zgarsa — qo'lda yozilgan jami bekor, odatiy narx qaytadi
                if (patch.quantity !== undefined && patch.quantity !== l.quantity) {
                    n.unitPrice = l.basePrice;
                    n.totalInput = undefined;
                }
                if (n.max !== null && n.quantity > n.max) n.quantity = n.max;
                if (n.quantity < 0) n.quantity = 0;
                return n;
            }),
        );

    const fillRemaining = (f: PayField) => form.set(f, String(Math.max(0, total - (paid - num(d[f])))));
    // Cashback: yoqilganda odatda butun balans (lekin jamidan oshmasdan) ishlatiladi
    const toggleCashback = (on: boolean) => form.setData((x) => ({ ...x, cashback_on: on, cashback_amount: on ? String(cashbackMax) : '' }));

    const goItems = () => {
        setLocalError(null);
        if (!d.vehicle_id) return setLocalError('Mashinani tanlang');
        if (!saleOnly && !d.odometer_reading) return setLocalError('Probegni kiriting');
        if (!intervalOk) return setLocalError(INTERVAL_ERROR);
        setStep('items');
    };

    const submit = async () => {
        setLocalError(null);
        if (lines.length === 0) return setLocalError('Kamida bitta mahsulot kiriting');
        if (cashbackUsed > cashbackBalance + 0.009) return setLocalError(`Cashback balansi: ${formatMoney(cashbackBalance)}`);
        if (lines.some((l) => l.quantity <= 0)) return setLocalError("Miqdori 0 bo'lgan qatorlarni o'chiring");
        if (overpaid) return setLocalError("To'langan summa jami summadan oshib ketdi");
        if (!intervalOk) {
            setStep('car');
            return setLocalError(INTERVAL_ERROR);
        }

        const dailyKm = Math.max(num(d.avg_daily_km), 1);
        const res = await form.submit('post', route('service-logs.store'), {
            vehicle_id: d.vehicle_id,
            service_date: d.service_date,
            // "Faqat savdo": probegga tegilmaydi — oxirgi servisdagi probeg qayta yoziladi
            odometer_reading: saleOnly ? (vehicle?.last_odometer_reading ?? 0) : num(d.odometer_reading),
            next_service_km: d.next_service_km,
            avg_monthly_km: Math.round(dailyKm * 30),
            service_type: saleOnly ? 'Savdo' : 'Servis',
            discount_amount: discount,
            earns_cashback: !discountOn,
            cashback_amount: cashbackUsed,
            notes: d.notes,
            products: lines.filter((l) => l.productId).map((l) => ({ id: l.productId, quantity: l.quantity, unit_price: l.unitPrice })),
            manual_items: lines.filter((l) => !l.productId).map((l) => ({ name: l.name, quantity: l.quantity, unit_price: l.unitPrice })),
            cash_amount: num(d.cash_amount),
            card_amount: num(d.card_amount),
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
                        {!saleOnly && (
                            <Field label="Hozirgi probeg (km)" required error={form.errors.odometer_reading}>
                                <Input inputMode="numeric" value={d.odometer_reading} onChange={(e) => form.set('odometer_reading', e.target.value.replace(/\D/g, ''))} placeholder="Masalan 125000" />
                            </Field>
                        )}
                        <Field label="Keyingi servisgacha" error={form.errors.next_service_km}>
                            <div className="flex flex-wrap gap-2">
                                <Chip active={saleOnly} onClick={() => form.set('next_service_km', 0)}>
                                    0 · Faqat savdo
                                </Chip>
                                {INTERVALS.map((km) => (
                                    <Chip key={km} active={d.next_service_km === km} onClick={() => form.set('next_service_km', km)}>
                                        {formatKm(km)}
                                    </Chip>
                                ))}
                            </div>
                            <Input
                                className="mt-2"
                                inputMode="numeric"
                                value={String(d.next_service_km)}
                                onChange={(e) => form.set('next_service_km', Number(e.target.value.replace(/\D/g, '').slice(0, 5)) || 0)}
                                placeholder="Yoki qo'lda kiriting, masalan 6500"
                            />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Kuniga ~km">
                                <Input inputMode="numeric" value={d.avg_daily_km} onChange={(e) => form.set('avg_daily_km', e.target.value.replace(/\D/g, ''))} />
                            </Field>
                            <Field label="Sana" error={form.errors.service_date}>
                                <Input type="date" value={d.service_date} onChange={(e) => form.set('service_date', e.target.value)} />
                            </Field>
                        </div>
                        {saleOnly ? (
                            <p className="text-xs text-slate-500">Faqat savdo yoziladi: probeg, keyingi servis va eslatmalar o'zgarmaydi.</p>
                        ) : d.odometer_reading && (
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
                    {info && (info.oil_capacity_liters || info.antifreeze_capacity_min_liters || info.antifreeze_capacity_max_liters) && (
                        <div className="flex flex-wrap gap-2">
                            {info.oil_capacity_liters && (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                                    <Droplet className="size-4" /> Moy: {formatNumber(info.oil_capacity_liters, 2)} L
                                </span>
                            )}
                            {(info.antifreeze_capacity_min_liters || info.antifreeze_capacity_max_liters) && (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                                    <Snowflake className="size-4" /> Antifriz: {liters(info.antifreeze_capacity_min_liters, info.antifreeze_capacity_max_liters)}
                                </span>
                            )}
                        </div>
                    )}

                    <SearchBar value={productQuery} onChange={setProductQuery} placeholder="Mahsulot qidirish…" delay={0} />

                    {productQuery.trim() ? (
                        <Section>
                            {foundProducts.length === 0 && <Row title="Mahsulot topilmadi" />}
                            {foundProducts.map((p) => (
                                <PickRow key={p.id} p={p} line={inCart.get(p.id)} hint={linked.get(p.id)} onAdd={() => addProduct(p)} onRemove={() => removeProduct(p.id)} onQty={(q) => updateLine(`p${p.id}`, { quantity: q })} />
                            ))}
                        </Section>
                    ) : currentCat || catGroups.length <= 1 ? (
                        <Section
                            title={
                                catGroups.length > 1 ? (
                                    <button type="button" onClick={() => setOpenCat(null)} className="-ml-1 inline-flex items-center gap-0.5 normal-case text-amber-700 dark:text-amber-400">
                                        <ChevronLeft className="size-4" /> {currentCat?.name}
                                    </button>
                                ) : (
                                    'Mahsulotlar'
                                )
                            }
                        >
                            {(currentCat ?? catGroups[0]) && (
                                <>
                                    {currentCat && currentCat.linked > 0 && !showAll && (
                                        <p className="bg-emerald-50 px-4 py-2 text-xs text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">Shu mashinaga mos mahsulotlar</p>
                                    )}
                                    {currentCat && viscosities.length > 1 && (
                                        <div className="flex gap-1.5 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
                                            {[null, ...viscosities].map((v) => (
                                                <button
                                                    key={v ?? 'all'}
                                                    type="button"
                                                    onClick={() => setVisc(v)}
                                                    className={cx(
                                                        'shrink-0 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap',
                                                        visc === v ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                                                    )}
                                                >
                                                    {v ?? 'Hammasi'}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {(currentCat ? catItems : (catGroups[0]?.items ?? []).slice(0, 80)).map((p) => (
                                        <PickRow key={p.id} p={p} line={inCart.get(p.id)} hint={linked.get(p.id)} onAdd={() => addProduct(p)} onRemove={() => removeProduct(p.id)} onQty={(q) => updateLine(`p${p.id}`, { quantity: q })} />
                                    ))}
                                    {currentCat && currentCat.linked > 0 && (
                                        <button type="button" onClick={() => (setShowAll((v) => !v), setVisc(null))} className="w-full px-4 py-2.5 text-center text-sm font-medium text-amber-700 dark:text-amber-400">
                                            {showAll ? 'Faqat mos mahsulotlar' : `Barchasini ko'rsatish (${currentCat.items.length})`}
                                        </button>
                                    )}
                                    {catGroups.length === 0 && <Row title="Mahsulot yo'q" />}
                                </>
                            )}
                        </Section>
                    ) : (
                        <div className="grid grid-cols-2 gap-2">
                            {(allCats ? catGroups : [...mainCats, ...catGroups.filter((g) => !mainCats.includes(g) && cartByCat.get(g.id))]).map((g) => {
                                const picked = cartByCat.get(g.id) ?? 0;
                                return (
                                    <button
                                        key={g.id}
                                        type="button"
                                        onClick={() => openCategory(g.id)}
                                        className={cx(
                                            'relative flex min-h-16 flex-col justify-between rounded-2xl bg-white p-3 text-left shadow-xs ring-1 active:scale-[0.98] dark:bg-slate-900',
                                            picked ? 'ring-2 ring-emerald-500' : 'ring-slate-200/60 dark:ring-slate-800',
                                        )}
                                    >
                                        <span className="line-clamp-2 pr-5 text-sm leading-tight font-semibold">{g.name}</span>
                                        <span className={cx('mt-1 text-xs', g.linked ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'text-slate-500')}>
                                            {g.linked ? `${g.linked} ta mos` : `${g.items.length} ta`}
                                        </span>
                                        {picked > 0 ? (
                                            <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">{picked}</span>
                                        ) : (
                                            <ChevronRight className="absolute top-2.5 right-2 size-4 text-slate-300" />
                                        )}
                                    </button>
                                );
                            })}
                            {mainCats.length < catGroups.length && (
                                <button
                                    type="button"
                                    onClick={() => setAllCats((v) => !v)}
                                    className="col-span-2 rounded-2xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-700 active:scale-[0.99] dark:bg-slate-800 dark:text-slate-200"
                                >
                                    {allCats ? 'Faqat asosiylari' : `Barchasini ko'rish (${catGroups.length} ta kategoriya)`}
                                </button>
                            )}
                        </div>
                    )}

                    {manualOpen ? (
                        <Section title="Qo'lda qo'shish (ombordan emas)">
                            <div className="flex gap-2 p-3">
                                <Input className="flex-[2]" value={manual.name} onChange={(e) => setManual((m) => ({ ...m, name: e.target.value }))} placeholder="Nomi" />
                                <Input className="flex-1" inputMode="decimal" value={manual.price} onChange={(e) => setManual((m) => ({ ...m, price: e.target.value }))} placeholder="Narx" />
                                <button type="button" onClick={addManual} className="shrink-0 rounded-xl bg-amber-500 px-3 text-slate-950" aria-label="Qo'shish">
                                    <Plus className="size-5" />
                                </button>
                            </div>
                        </Section>
                    ) : (
                        <button type="button" onClick={() => setManualOpen(true)} className="w-full text-center text-sm font-medium text-slate-500">
                            + Ro'yxatda yo'q narsani qo'lda qo'shish
                        </button>
                    )}

                    {lines.length > 0 && (
                        <Section title={`Tanlanganlar (${lines.length})`}>
                            {lines.map((l) => (
                                <div key={l.key} className="space-y-1.5 px-3 py-2">
                                    <div className="flex items-start gap-2">
                                        <p className="line-clamp-2 min-w-0 flex-1 text-sm leading-tight font-medium">
                                            {l.name}
                                            {!l.productId && <span className="ml-1.5"><Badge>Qo'lda</Badge></span>}
                                        </p>
                                        <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="-mt-0.5 p-1 text-slate-400" aria-label="O'chirish">
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <QtyInput value={l.quantity} onChange={(q) => updateLine(l.key, { quantity: q })} />
                                        <span className="w-8 text-xs text-slate-500">{shortUnit(l.unit)}</span>
                                        <div className="min-w-0 flex-1">
                                            <Input
                                                className={cx('text-right font-semibold [font-variant-numeric:tabular-nums]', l.unitPrice !== l.basePrice && 'ring-2 ring-amber-400')}
                                                inputMode="decimal"
                                                aria-label="Jami summa"
                                                // Qatorning jami summasi: o'zgartirilsa — narx = summa / miqdor. Bo'shatib yangidan yozish mumkin.
                                                value={l.totalInput ?? String(Math.round(l.quantity * l.unitPrice * 100) / 100)}
                                                onChange={(e) => setLineTotal(l.key, e.target.value)}
                                                onFocus={(e) => {
                                                    const el = e.target;
                                                    requestAnimationFrame(() => el.select());
                                                }}
                                                onBlur={() => l.totalInput === '' && updateLine(l.key, { totalInput: undefined })}
                                            />
                                        </div>
                                    </div>
                                    {l.unitPrice !== l.basePrice && l.quantity > 0 && (
                                        <p className="text-right text-[11px] text-slate-500 [font-variant-numeric:tabular-nums]">
                                            {formatMoney(l.unitPrice)} / {shortUnit(l.unit) || 'dona'} · odatiy {formatMoney(l.basePrice)}
                                        </p>
                                    )}
                                </div>
                            ))}
                            <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5 dark:border-slate-800">
                                <span className="text-sm font-semibold">Jami savdo</span>
                                <b className="text-lg [font-variant-numeric:tabular-nums]">{formatMoney(productsSubtotal)}</b>
                            </div>
                        </Section>
                    )}

                    <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-10">
                        <Button onClick={() => setStep('pay')}>{lines.length ? `Davom etish · ${lines.length} ta tanlandi` : 'Davom etish'}</Button>
                    </div>
                </>
            )}

            {step === 'pay' && (
                <>
                    <div className="space-y-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
                        {discountPercent > 0 && (
                            <Toggle
                                label={`Cashback yig'ish ${discountPercent}%`}
                                hint={d.collect_cashback ? `Chegirmasiz to'liq narx, ${discountPercent}% cashback sifatida yig'iladi` : `${discountPercent}% chegirma darhol berildi, cashback yig'ilmaydi`}
                                checked={d.collect_cashback}
                                onChange={(v) => form.set('collect_cashback', v)}
                            />
                        )}
                        <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                            {discount > 0 && (
                                <>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Summa</span>
                                        <span className="[font-variant-numeric:tabular-nums]">{formatMoney(productsSubtotal)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Chegirma {discountPercent}%</span>
                                        <span className="[font-variant-numeric:tabular-nums] text-emerald-700 dark:text-emerald-400">−{formatMoney(discount)}</span>
                                    </div>
                                </>
                            )}
                            <div className="flex justify-between">
                                <span className="text-slate-500">Jami</span>
                                <b className="text-lg [font-variant-numeric:tabular-nums]">{formatMoney(total)}</b>
                            </div>
                            {cashbackUsed > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Cashbackdan</span>
                                    <span className="[font-variant-numeric:tabular-nums] text-emerald-700 dark:text-emerald-400">−{formatMoney(cashbackUsed)}</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-slate-500">To'landi</span>
                                <span className="[font-variant-numeric:tabular-nums]">{formatMoney(paid)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Qoldiq (qarz)</span>
                                <span className={cx('[font-variant-numeric:tabular-nums] font-semibold', remaining > 0 && 'text-red-600')}>{formatMoney(remaining)}</span>
                            </div>
                        </div>
                        <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-emerald-800 dark:text-emerald-300">Mijozning cashback'i</span>
                                <b className="[font-variant-numeric:tabular-nums] text-emerald-700 dark:text-emerald-300">{formatMoney(cashbackBalance)}</b>
                            </div>
                            {cashbackBalance > 0 && (
                                <>
                                    <Toggle label="Cashbackdan to'lash" hint={d.cashback_on ? undefined : "O'chiq bo'lsa, cashback tegilmaydi va yig'ilishda davom etadi"} checked={d.cashback_on} onChange={toggleCashback} />
                                    {d.cashback_on && (
                                        <Field label="Cashbackdan qancha" error={form.errors.cashback_amount}>
                                            <div className="flex gap-2">
                                                <Input inputMode="decimal" value={d.cashback_amount} onChange={(e) => form.set('cashback_amount', e.target.value)} placeholder="0" />
                                                <button type="button" onClick={() => form.set('cashback_amount', String(cashbackMax))} className="shrink-0 rounded-xl bg-white px-3 text-xs font-semibold text-emerald-700 dark:bg-slate-800 dark:text-emerald-300">
                                                    Hammasi
                                                </button>
                                            </div>
                                        </Field>
                                    )}
                                </>
                            )}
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

/** "0W-20" < "5W-30" < "10W-40" < "75W-90": avval qishki, keyin yozgi raqam bo'yicha. */
function compareViscosity(a: string, b: string): number {
    const parse = (v: string) => (v.match(/\d+/g) ?? []).map(Number);
    const [a1 = 0, a2 = 0] = parse(a);
    const [b1 = 0, b2 = 0] = parse(b);
    return a1 - b1 || a2 - b2 || a.localeCompare(b);
}

const MAIN_CATEGORIES = [/motor moy.*yengil|^motor moyi$/, /antifriz/, /salon filtr/, /havo filtr/, /^moy filtr|motor filtr/];

function shortUnit(unit: string): string {
    const u = unit.toLowerCase();
    if (u.startsWith('lit')) return 'L';
    if (u === 'dona' || u === 'ta') return 'ta';
    return unit;
}

function liters(min: Num | null, max: Num | null): string {
    const a = min ? num(min) : null;
    const b = max ? num(max) : null;
    if (a && b && a !== b) return `${formatNumber(a, 2)}–${formatNumber(b, 2)} L`;
    return `${formatNumber((a ?? b)!, 2)} L`;
}

/** Miqdor kiritish: "3.5" kabi o'nlik sonlarni yozib bo'ladi. */
function QtyInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
    const [text, setText] = useState(String(value));
    useEffect(() => {
        if (num(text.replace(',', '.')) !== value) setText(String(value));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);
    return (
        <input
            inputMode="decimal"
            value={text}
            onClick={(e) => e.stopPropagation()}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
                const t = e.target.value.replace(/[^\d.,]/g, '');
                setText(t);
                onChange(num(t.replace(',', '.')));
            }}
            className="w-16 shrink-0 rounded-lg border-0 bg-slate-100 px-2 py-1.5 text-center text-sm font-semibold focus:ring-2 focus:ring-amber-500 dark:bg-slate-800"
        />
    );
}

/** Ixcham mahsulot qatori: bosilsa qo'shiladi (yashil + ✓), qayta bosilsa olib tashlanadi; miqdor shu yerda o'zgaradi. */
function PickRow({ p, line, hint, onAdd, onRemove, onQty }: { p: PosProduct; line?: Line; hint?: number; onAdd: () => void; onRemove: () => void; onQty: (q: number) => void }) {
    const added = !!line;
    return (
        <div
            role="button"
            onClick={added ? onRemove : onAdd}
            className={cx('flex items-center gap-2 px-3 py-2 transition-colors', added ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'active:bg-slate-50 dark:active:bg-slate-800')}
        >
            <span className={cx('flex size-6 shrink-0 items-center justify-center rounded-full', added ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800')}>
                {added ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
            </span>
            <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm leading-tight">{p.name}</span>
                {!added && hint ? <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">{formatNumber(hint, 2)} {shortUnit(p.unit)} tavsiya</span> : null}
            </span>
            {added && (
                <>
                    <QtyInput value={line.quantity} onChange={onQty} />
                    <span className="w-6 text-xs text-slate-500">{shortUnit(p.unit)}</span>
                </>
            )}
        </div>
    );
}
