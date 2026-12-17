import { router, useForm, usePage } from '@inertiajs/react';
import { ChevronDown, Droplets, Eye, EyeOff, Package, Pencil, Plus, Snowflake, Trash2, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Badge, Button, Card, cx, EmptyState, Field, Input, Modal, PageHeader, Select } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatNumber, normalizeSearch, num } from '@/lib/format';
import type { Num } from '@/types';

interface LinkedProduct {
    id: number;
    name: string;
    unit: string;
    category_id: number | null;
    pivot: { quantity: Num };
}

interface OptionProduct {
    id: number;
    name: string;
    unit: string;
    category_id: number | null;
}

type Categories = Record<number, string>;

const NO_CATEGORY = 'Kategoriyasiz';

/** Mahsulotlarni kategoriya nomi bo'yicha guruhlaydi (kategoriyalar alifbo tartibida, kategoriyasizlar oxirida). */
function groupByCategory<T extends { category_id: number | null }>(items: T[], categories: Categories): [string, T[]][] {
    const groups = new Map<string, T[]>();
    for (const item of items) {
        const name = (item.category_id !== null && categories[item.category_id]) || NO_CATEGORY;
        groups.set(name, [...(groups.get(name) ?? []), item]);
    }
    return [...groups.entries()].sort(([a], [b]) => (a === NO_CATEGORY ? 1 : b === NO_CATEGORY ? -1 : a.localeCompare(b)));
}

interface CarModel {
    id: number;
    name: string;
    oil_capacity_liters: Num | null;
    antifreeze_capacity_min_liters: Num | null;
    antifreeze_capacity_max_liters: Num | null;
    products: LinkedProduct[];
}

interface CarMake {
    id: number;
    name: string;
    sort_order: number;
    car_models: CarModel[];
}

const opts = { preserveScroll: true, preserveState: true };
const str = (v: Num | null) => (v === null || v === undefined ? '' : String(num(v)));

/** Avtomobil markalari → modellar (moy/antifriz hajmi) → tavsiya etilgan mahsulotlar. */
export default function CarMakesIndex({ carMakes, products, categories: rawCategories }: { carMakes: CarMake[]; products: OptionProduct[]; categories?: Categories | [] }) {
    // Bo'sh bo'lsa server [] yuboradi
    const categories: Categories = Array.isArray(rawCategories) ? {} : (rawCategories ?? {});
    const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('search') ?? '');
    const [open, setOpen] = useState<Record<number, boolean>>({});
    const [makeModal, setMakeModal] = useState<CarMake | 'new' | null>(null);
    // Mahsulotlar standart yashirin — model qidirish oson bo'lishi uchun; tanlov brauzerda saqlanadi
    const [showProducts, setShowProducts] = useState(() => localStorage.getItem('carMakes.showProducts') === '1');
    const toggleProducts = () =>
        setShowProducts((v) => {
            localStorage.setItem('carMakes.showProducts', v ? '0' : '1');
            return !v;
        });

    // Qidiruv mijoz tomonida (barcha markalar sahifada bor)
    const filtered = useMemo(() => {
        const term = normalizeSearch(query);
        if (!term) return carMakes;
        return carMakes
            .map((make) => {
                if (normalizeSearch(make.name).includes(term)) return make;
                const models = make.car_models.filter((m) => normalizeSearch(m.name).includes(term));
                return models.length ? { ...make, car_models: models } : null;
            })
            .filter((m): m is CarMake => m !== null);
    }, [carMakes, query]);

    return (
        <AppLayout
            title="Avto markalari"
            titleActions={
                // Sarlavha yonida — topish oson; tepa panel sticky, model topilgach yuqoriga qaytmasdan yoqib/o'chirish mumkin
                <Button size="sm" variant={showProducts ? 'dark' : 'secondary'} icon={showProducts ? <Eye className="size-4" /> : <EyeOff className="size-4" />} onClick={toggleProducts} title="Bog'langan mahsulotlarni ko'rsatish/yashirish">
                    <span className="hidden sm:inline">Mahsulotlar: {showProducts ? "ko'rinadi" : 'yashirin'}</span>
                </Button>
            }
        >
            <PageHeader
                title="Avtomobil markalari va modellari"
                description="Model uchun moy va antifriz hajmi hamda tavsiya mahsulotlari — kassada avtomatik taklif qilinadi"
                actions={
                    <Button icon={<Plus className="size-4" />} onClick={() => setMakeModal('new')}>
                        Yangi marka
                    </Button>
                }
            />

            <div className="flex flex-wrap items-center gap-3">
                <LocalSearch value={query} onChange={setQuery} />
                <span className="text-xs text-slate-500">
                    {filtered.length} marka · {filtered.reduce((s, m) => s + m.car_models.length, 0)} model
                </span>
            </div>

            {filtered.length === 0 ? (
                <Card>
                    <EmptyState title="Hech narsa topilmadi" />
                </Card>
            ) : (
                <div className="space-y-3">
                    {filtered.map((make) => {
                        const isOpen = open[make.id] ?? !!query;
                        return (
                            <Card key={make.id} className="overflow-hidden">
                                <div className="flex items-center justify-between gap-3 px-5 py-3">
                                    <button type="button" onClick={() => setOpen((o) => ({ ...o, [make.id]: !isOpen }))} className="flex flex-1 items-center gap-3 text-left">
                                        <ChevronDown className={cx('size-4 text-slate-400 transition-transform', !isOpen && '-rotate-90')} />
                                        <span className="font-bold">{make.name}</span>
                                        <Badge>{make.car_models.length} model</Badge>
                                        <span className="font-mono text-[11px] text-slate-400">tartib: {make.sort_order}</span>
                                    </button>
                                    <div className="flex gap-1">
                                        <button type="button" onClick={() => setMakeModal(make)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" title="Tahrirlash">
                                            <Pencil className="size-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => window.confirm(`"${make.name}" markasini va uning barcha modellarini o'chirmoqchimisiz?`) && router.delete(route('car-makes.destroy', make.id), opts)}
                                            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                            title="O'chirish"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                </div>
                                {isOpen && (
                                    <div className="space-y-3 border-t border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                                        {make.car_models.map((model) => (
                                            <ModelRow key={model.id} model={model} products={products} categories={categories} showProducts={showProducts} />
                                        ))}
                                        <NewModelForm makeId={make.id} />
                                    </div>
                                )}
                            </Card>
                        );
                    })}
                </div>
            )}

            <MakeModal value={makeModal} onClose={() => setMakeModal(null)} />
        </AppLayout>
    );
}

function LocalSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
    // Barcha markalar bitta sahifada keladi — server so'rovisiz lokal filtr yetarli
    return <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Marka yoki model nomi…" className="h-9 w-full sm:w-72" type="search" />;
}

function Specs({ model }: { model: CarModel }) {
    return (
        <div className="flex flex-wrap gap-1.5">
            {model.oil_capacity_liters ? (
                <Badge tone="amber">
                    <Droplets className="size-3" /> {formatNumber(model.oil_capacity_liters, 2)} L
                </Badge>
            ) : (
                <Badge>Moy hajmi yo'q</Badge>
            )}
            {(model.antifreeze_capacity_min_liters || model.antifreeze_capacity_max_liters) && (
                <Badge tone="sky">
                    <Snowflake className="size-3" /> {formatNumber(model.antifreeze_capacity_min_liters, 2)}–{formatNumber(model.antifreeze_capacity_max_liters, 2)} L
                </Badge>
            )}
        </div>
    );
}

function ModelRow({ model, products, categories, showProducts }: { model: CarModel; products: OptionProduct[]; categories: Categories; showProducts: boolean }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState({
        name: model.name,
        oil_capacity_liters: str(model.oil_capacity_liters),
        antifreeze_capacity_min_liters: str(model.antifreeze_capacity_min_liters),
        antifreeze_capacity_max_liters: str(model.antifreeze_capacity_max_liters),
    });
    const [link, setLink] = useState({ product_id: '', quantity: model.oil_capacity_liters ? str(model.oil_capacity_liters) : '1' });
    const errors = usePage().props.errors;
    const linkedIds = new Set(model.products.map((p) => p.id));
    const linkedGroups = useMemo(() => groupByCategory(model.products, categories), [model.products, categories]);
    const optionGroups = useMemo(() => groupByCategory(products.filter((p) => !linkedIds.has(p.id)), categories), [products, model.products, categories]); // eslint-disable-line react-hooks/exhaustive-deps

    const save = (e: FormEvent) => {
        e.preventDefault();
        router.put(route('car-makes.models.update', model.id), draft, { ...opts, onSuccess: () => setEditing(false) });
    };

    const attach = (e: FormEvent) => {
        e.preventDefault();
        if (!link.product_id) return;
        router.post(route('car-makes.models.products.attach', model.id), { product_id: Number(link.product_id), quantity: num(link.quantity) }, { ...opts, onSuccess: () => setLink({ ...link, product_id: '' }) });
    };

    const updateQty = (product: LinkedProduct) => {
        const value = window.prompt(`${product.name} — miqdor (${product.unit})`, str(product.pivot.quantity));
        if (value !== null && num(value) > 0) router.put(route('car-makes.models.products.update', [model.id, product.id]), { quantity: num(value) }, opts);
    };

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            {editing ? (
                <form onSubmit={save} className="grid gap-3 sm:grid-cols-5">
                    <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="sm:col-span-2" required />
                    <Input type="number" step="0.01" min={0} placeholder="Moy, L" value={draft.oil_capacity_liters} onChange={(e) => setDraft({ ...draft, oil_capacity_liters: e.target.value })} />
                    <Input type="number" step="0.01" min={0} placeholder="Antifriz min" value={draft.antifreeze_capacity_min_liters} onChange={(e) => setDraft({ ...draft, antifreeze_capacity_min_liters: e.target.value })} />
                    <Input type="number" step="0.01" min={0} placeholder="Antifriz max" value={draft.antifreeze_capacity_max_liters} onChange={(e) => setDraft({ ...draft, antifreeze_capacity_max_liters: e.target.value })} />
                    <div className="flex gap-2 sm:col-span-5">
                        <Button type="submit" size="sm">
                            Saqlash
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                            Bekor
                        </Button>
                    </div>
                </form>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold">{model.name}</span>
                        <Specs model={model} />
                        {!showProducts && model.products.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400" title="Bog'langan mahsulotlar">
                                <Package className="size-3" />
                                {model.products.length}
                            </span>
                        )}
                    </div>
                    <div className="flex gap-1">
                        <button type="button" onClick={() => setEditing(true)} className="rounded p-1.5 text-slate-400 hover:text-slate-700" title="Tahrirlash">
                            <Pencil className="size-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => window.confirm(`"${model.name}" modelini o'chirmoqchimisiz?`) && router.delete(route('car-makes.models.destroy', model.id), opts)}
                            className="rounded p-1.5 text-slate-400 hover:text-red-600"
                            title="O'chirish"
                        >
                            <Trash2 className="size-3.5" />
                        </button>
                    </div>
                </div>
            )}

            {showProducts && linkedGroups.length > 0 && (
                <div className="mt-3 space-y-2">
                    {linkedGroups.map(([category, items]) => (
                        <div key={category} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
                            <div className="shrink-0 pt-0.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase sm:w-44">
                                {category} <span className="font-mono font-normal text-slate-400">({items.length})</span>
                            </div>
                            <div className="flex flex-1 flex-wrap items-center gap-1.5">
                                {items.map((product) => (
                                    <span key={product.id} className="inline-flex items-center gap-1 rounded-md bg-slate-100 py-0.5 pr-1 pl-2 text-[11px] font-semibold dark:bg-slate-800">
                                        <button type="button" onClick={() => updateQty(product)} className="hover:text-amber-600" title="Miqdorni o'zgartirish">
                                            {product.name} · {formatNumber(product.pivot.quantity, 2)} {product.unit}
                                        </button>
                                        <button type="button" onClick={() => router.delete(route('car-makes.models.products.detach', [model.id, product.id]), opts)} className="rounded p-0.5 text-slate-400 hover:text-red-600" aria-label="Uzish">
                                            <X className="size-3" />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showProducts && (
                <form onSubmit={attach} className="mt-3 flex flex-wrap gap-2">
                    <Select value={link.product_id} onChange={(e) => setLink({ ...link, product_id: e.target.value })} className="h-8 min-w-56 flex-1 text-xs">
                        <option value="">+ Tavsiya mahsulot bog'lash…</option>
                        {optionGroups.map(([category, items]) => (
                            <optgroup key={category} label={category}>
                                {items.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} ({p.unit})
                                    </option>
                                ))}
                            </optgroup>
                        ))}
                    </Select>
                    <Input type="number" step="0.01" min={0.01} value={link.quantity} onChange={(e) => setLink({ ...link, quantity: e.target.value })} className="h-8 w-24 font-mono text-xs" aria-label="Miqdor" />
                    <Button type="submit" size="sm" variant="dark" disabled={!link.product_id}>
                        Bog'lash
                    </Button>
                </form>
            )}
            {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>}
        </div>
    );
}

function NewModelForm({ makeId }: { makeId: number }) {
    const form = useForm({ car_make_id: makeId, name: '', oil_capacity_liters: '', antifreeze_capacity_min_liters: '', antifreeze_capacity_max_liters: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('car-makes.models.store'), { preserveScroll: true, onSuccess: () => form.reset('name', 'oil_capacity_liters', 'antifreeze_capacity_min_liters', 'antifreeze_capacity_max_liters') });
    };

    return (
        <form onSubmit={submit} className="grid gap-2 rounded-xl border border-dashed border-slate-300 p-3 sm:grid-cols-6 dark:border-slate-700">
            <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="Yangi model, masalan: Cobalt 1.5" className="h-9 sm:col-span-2" required />
            <Input type="number" step="0.01" min={0} value={form.data.oil_capacity_liters} onChange={(e) => form.setData('oil_capacity_liters', e.target.value)} placeholder="Moy, L" className="h-9" />
            <Input type="number" step="0.01" min={0} value={form.data.antifreeze_capacity_min_liters} onChange={(e) => form.setData('antifreeze_capacity_min_liters', e.target.value)} placeholder="Antifriz min" className="h-9" />
            <Input type="number" step="0.01" min={0} value={form.data.antifreeze_capacity_max_liters} onChange={(e) => form.setData('antifreeze_capacity_max_liters', e.target.value)} placeholder="Antifriz max" className="h-9" />
            <Button type="submit" size="sm" icon={<Plus className="size-3.5" />} loading={form.processing} className="h-9">
                Model qo'shish
            </Button>
            {form.errors.name && <p className="text-xs text-red-600 sm:col-span-6">{form.errors.name}</p>}
        </form>
    );
}

function MakeModal({ value, onClose }: { value: CarMake | 'new' | null; onClose: () => void }) {
    const editing = value && value !== 'new' ? value : null;
    const form = useForm({ name: '', sort_order: '100' });
    const [lastKey, setLastKey] = useState<string | null>(null);
    const key = value === null ? null : editing ? `e${editing.id}` : 'new';

    // Modal ochilganda formani to'ldiramiz (render paytida, effektsiz)
    if (key !== lastKey) {
        setLastKey(key);
        if (key) form.setData({ name: editing?.name ?? '', sort_order: String(editing?.sort_order ?? 100) });
    }

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };
        if (editing) form.put(route('car-makes.update', editing.id), options);
        else form.post(route('car-makes.store'), options);
    };

    return (
        <Modal
            open={value !== null}
            onClose={onClose}
            title={editing ? `${editing.name} — tahrirlash` : 'Yangi marka'}
            size="sm"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Bekor qilish
                    </Button>
                    <Button type="submit" form="make-form" loading={form.processing}>
                        Saqlash
                    </Button>
                </>
            }
        >
            <form id="make-form" onSubmit={submit} className="space-y-4">
                <Field label="Nomi" error={form.errors.name} required>
                    <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus />
                </Field>
                <Field label="Tartib raqami" error={form.errors.sort_order} hint="Kichik raqam — ro'yxatda yuqorida">
                    <Input type="number" min={0} max={9999} value={form.data.sort_order} onChange={(e) => form.setData('sort_order', e.target.value)} />
                </Field>
            </form>
        </Modal>
    );
}
