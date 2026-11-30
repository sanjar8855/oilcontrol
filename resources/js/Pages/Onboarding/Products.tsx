import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Alert, Button, cx } from '@/Components/ui';
import OnboardingLayout from '@/Layouts/OnboardingLayout';

interface CatalogProduct {
    id: number;
    name: string;
    unit: string;
}

interface Values {
    stock_quantity: number;
    purchase_price: number;
    selling_price: number;
}

const DEFAULT_PRICES: Record<string, Pick<Values, 'purchase_price' | 'selling_price'>> = {
    'Motor moyi (Cobalt)': { purchase_price: 50000, selling_price: 60000 },
    'Havo filtri (Cobalt)': { purchase_price: 20000, selling_price: 25000 },
    'Moy filtri (Cobalt)': { purchase_price: 15000, selling_price: 20000 },
};

const defaults = (p: CatalogProduct): Values => ({ stock_quantity: 10, purchase_price: DEFAULT_PRICES[p.name]?.purchase_price ?? 0, selling_price: DEFAULT_PRICES[p.name]?.selling_price ?? 0 });

const cell = 'h-9 w-full rounded-md border border-slate-300 bg-white px-2 font-mono text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950';

/** 1-qadam: global katalogdan birinchi mahsulotlarni omborga kiritish. */
export default function OnboardingProducts({ products }: { products: CatalogProduct[] }) {
    const [selected, setSelected] = useState<Record<number, Values>>(() => Object.fromEntries(products.map((p) => [p.id, defaults(p)])));
    const form = useForm({});
    const error = (form.errors as Record<string, string>).error;

    const toggle = (p: CatalogProduct) =>
        setSelected((s) => {
            const next = { ...s };
            if (next[p.id]) delete next[p.id];
            else next[p.id] = defaults(p);
            return next;
        });

    const update = (id: number, patch: Partial<Values>) => setSelected((s) => ({ ...s, [id]: { ...s[id], ...patch } }));

    const submit = () => {
        form.transform(() => ({ items: Object.entries(selected).map(([id, v]) => ({ global_product_id: Number(id), ...v })) }));
        form.post(route('onboarding.products.store'));
    };

    return (
        <OnboardingLayout step={1} title="Omborga birinchi mahsulotlarni kiriting" description="Tayyor katalogdan tanlang — miqdor va narxlarni keyin ham o'zgartirish mumkin.">
            {error && (
                <Alert tone="red" className="mb-4">
                    {error}
                </Alert>
            )}
            {products.length === 0 ? (
                <p className="text-sm text-slate-500">Katalogda mahsulot yo'q. Keyingi qadamga o'ting.</p>
            ) : (
                <ul className="space-y-3">
                    {products.map((p) => {
                        const values = selected[p.id];
                        return (
                            <li key={p.id} className={cx('rounded-xl border p-4', values ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-500/5' : 'border-slate-200 dark:border-slate-800')}>
                                <label className="flex cursor-pointer items-center gap-3">
                                    <input type="checkbox" className="size-4 accent-amber-500" checked={!!values} onChange={() => toggle(p)} />
                                    <span className="font-semibold">{p.name}</span>
                                    <span className="text-xs text-slate-500">({p.unit})</span>
                                </label>
                                {values && (
                                    <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                                        <label>
                                            <span className="mb-1 block text-slate-500">Miqdor ({p.unit})</span>
                                            <input type="number" min={0} step="0.01" className={cell} value={values.stock_quantity} onChange={(e) => update(p.id, { stock_quantity: Number(e.target.value) })} />
                                        </label>
                                        <label>
                                            <span className="mb-1 block text-slate-500">Kirim narxi</span>
                                            <input type="number" min={0} className={cell} value={values.purchase_price} onChange={(e) => update(p.id, { purchase_price: Number(e.target.value) })} />
                                        </label>
                                        <label>
                                            <span className="mb-1 block text-slate-500">Sotuv narxi</span>
                                            <input type="number" min={0} className={cell} value={values.selling_price} onChange={(e) => update(p.id, { selling_price: Number(e.target.value) })} />
                                        </label>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
            <Button className="mt-6 w-full" onClick={submit} loading={form.processing}>
                Davom etish →
            </Button>
        </OnboardingLayout>
    );
}
