import { router } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import GlobalProductForm, { type GlobalProductData } from '@/Components/GlobalProductForm';
import { Badge, Button, Card, CardHeader, Input, PageHeader, Select } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatNumber, num } from '@/lib/format';
import type { Num } from '@/types';

interface CarModel {
    id: number;
    name: string;
    car_make_id: number;
    pivot?: { quantity: Num };
}

interface Props {
    product: GlobalProductData & { car_models: CarModel[] };
    categoryNames: string[];
    brands: { id: number; name: string }[];
    viscosityOptions: string[];
    carMakes: { id: number; name: string; car_models: CarModel[] }[];
    [key: string]: unknown;
}

const opts = { preserveScroll: true, preserveState: true };

export default function GlobalProductsEdit({ product, categoryNames, brands, viscosityOptions, carMakes }: Props) {
    const [link, setLink] = useState({ car_model_id: '', quantity: '1' });
    const linked = new Set(product.car_models.map((m) => m.id));
    const makeName = (makeId: number) => carMakes.find((m) => m.id === makeId)?.name ?? '';

    const attach = (e: FormEvent) => {
        e.preventDefault();
        if (!link.car_model_id) return;
        router.post(route('global-products.car-models.attach', product.id), { car_model_id: Number(link.car_model_id), quantity: num(link.quantity) }, { ...opts, onSuccess: () => setLink({ ...link, car_model_id: '' }) });
    };

    const changeQty = (model: CarModel) => {
        const value = window.prompt(`${model.name} — miqdor (${product.unit})`, String(num(model.pivot?.quantity ?? 1)));
        if (value !== null && num(value) > 0) router.put(route('global-products.car-models.update', [product.id, model.id]), { quantity: num(value) }, opts);
    };

    return (
        <AppLayout title={`${product.name} — tahrirlash`}>
            <PageHeader title={product.name} description="Global katalog mahsuloti" back={route('global-products.index')} />
            <div className="grid gap-6 lg:grid-cols-5">
                <div className="lg:col-span-3">
                    <GlobalProductForm product={product} categoryNames={categoryNames} brands={brands} viscosityOptions={viscosityOptions} />
                </div>
                <Card className="h-fit lg:col-span-2">
                    <CardHeader title="Mos avtomobil modellari" description="Ustaxona kassasida shu modellar uchun tavsiya qilinadi" />
                    <div className="space-y-4 p-5">
                        <div className="flex flex-wrap gap-1.5">
                            {product.car_models.length === 0 && <p className="text-sm text-slate-500">Hali bog'lanmagan</p>}
                            {product.car_models.map((model) => (
                                <span key={model.id} className="inline-flex items-center gap-1 rounded-md bg-amber-100 py-0.5 pr-1 pl-2 text-[11px] font-semibold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                                    <button type="button" onClick={() => changeQty(model)} title="Miqdorni o'zgartirish">
                                        {makeName(model.car_make_id)} {model.name} · {formatNumber(model.pivot?.quantity, 2)} {product.unit}
                                    </button>
                                    <button type="button" onClick={() => router.delete(route('global-products.car-models.destroy', [product.id, model.id]), opts)} className="rounded p-0.5 hover:text-red-600" aria-label="Uzish">
                                        <X className="size-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                        <form onSubmit={attach} className="flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                            <Select value={link.car_model_id} onChange={(e) => setLink({ ...link, car_model_id: e.target.value })} className="h-9 flex-1 text-xs">
                                <option value="">Model tanlang…</option>
                                {carMakes.map((make) => (
                                    <optgroup key={make.id} label={make.name}>
                                        {make.car_models
                                            .filter((m) => !linked.has(m.id))
                                            .map((m) => (
                                                <option key={m.id} value={m.id}>
                                                    {m.name}
                                                </option>
                                            ))}
                                    </optgroup>
                                ))}
                            </Select>
                            <Input type="number" min={0.01} step="0.01" value={link.quantity} onChange={(e) => setLink({ ...link, quantity: e.target.value })} className="h-9 w-20 font-mono text-xs" aria-label="Miqdor" />
                            <Button type="submit" size="sm" variant="dark" className="h-9" disabled={!link.car_model_id}>
                                Bog'lash
                            </Button>
                        </form>
                        <p className="text-[11px] text-slate-500">
                            <Badge>Maslahat</Badge> Moy uchun miqdor = dvigatel moy hajmi (L), filtr uchun 1 dona.
                        </p>
                    </div>
                </Card>
            </div>
        </AppLayout>
    );
}
