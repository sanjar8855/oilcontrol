import { Link, router } from '@inertiajs/react';
import { Banknote, Save, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, Card, cx, EmptyState, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney, formatQty } from '@/lib/format';

interface Row {
    id: number;
    name: string;
    unit: string;
    sku: string | null;
    category: string | null;
    purchase_price: number;
    selling_price: number;
    stock_quantity: number;
    is_active: boolean;
}

type Field = 'purchase_price' | 'selling_price' | 'stock_quantity';
type Draft = Record<number, Record<Field, string>>;

const FIELDS: Field[] = ['purchase_price', 'selling_price', 'stock_quantity'];
const toDraft = (rows: Row[]): Draft => Object.fromEntries(rows.map((r) => [r.id, { purchase_price: String(r.purchase_price), selling_price: String(r.selling_price), stock_quantity: String(r.stock_quantity) }]));
const n = (v: string) => {
    const x = parseFloat(v.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(x) && x >= 0 ? x : NaN;
};

export default function ProductBrandsShow({ brand, products }: { brand: { id: number; name: string }; products: Row[] }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState<Draft>(() => toDraft(products));
    const [saving, setSaving] = useState(false);

    const changed = useMemo(
        () => (editing ? products.filter((p) => FIELDS.some((f) => n(draft[p.id][f]) !== p[f])) : []),
        [editing, draft, products],
    );
    const invalid = changed.some((p) => FIELDS.some((f) => Number.isNaN(n(draft[p.id][f]))));

    const start = () => (setDraft(toDraft(products)), setEditing(true));
    const set = (id: number, f: Field, v: string) => setDraft((d) => ({ ...d, [id]: { ...d[id], [f]: v } }));
    const save = () => {
        if (!changed.length || invalid) return;
        setSaving(true);
        router.put(
            route('product-brands.update', brand.id),
            // Faqat o'zgargan maydonlar — shu orada sotuv bo'lgan qoldiq eski qiymat bilan bosilib ketmasin
            { items: changed.map((p) => ({ id: p.id, ...Object.fromEntries(FIELDS.filter((f) => n(draft[p.id][f]) !== p[f]).map((f) => [f, n(draft[p.id][f])])) })) },
            { preserveScroll: true, onSuccess: () => setEditing(false), onFinish: () => setSaving(false) },
        );
    };

    const cell = 'border-b border-slate-100 px-3 py-1.5 align-middle dark:border-slate-800';
    const head = 'sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-900';
    const input = 'h-8 w-28 rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950';

    return (
        <AppLayout title={brand.name}>
            <PageHeader
                title={brand.name}
                description={`${products.length} ta mahsulot`}
                back={route('product-brands.index')}
                actions={
                    editing ? (
                        <>
                            <Button variant="secondary" icon={<X className="size-4" />} onClick={() => setEditing(false)} disabled={saving}>
                                Bekor qilish
                            </Button>
                            <Button icon={<Save className="size-4" />} onClick={save} loading={saving} disabled={!changed.length || invalid}>
                                Saqlash{changed.length ? ` (${changed.length})` : ''}
                            </Button>
                        </>
                    ) : (
                        products.length > 0 && (
                            <Button icon={<Banknote className="size-4" />} onClick={start}>
                                Narx qo'yish
                            </Button>
                        )
                    )
                }
            />
            <Card className="overflow-hidden">
                {products.length === 0 ? (
                    <EmptyState title="Bu brendda mahsulot yo'q" />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr>
                                    <th className={head}>Mahsulot</th>
                                    <th className={cx(head, 'text-right')}>Tan narx</th>
                                    <th className={cx(head, 'text-right')}>Sotuv narx</th>
                                    <th className={cx(head, 'text-right')}>Qoldiq</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((p) => {
                                    const d = draft[p.id];
                                    return (
                                        <tr key={p.id} className={cx('hover:bg-slate-50/70 dark:hover:bg-slate-800/40', !p.is_active && 'opacity-50')}>
                                            <td className={cell}>
                                                <Link href={route('products.show', p.id)} className="font-medium leading-tight hover:text-amber-600">
                                                    {p.name}
                                                </Link>
                                                {p.category && <span className="ml-2 text-[11px] text-slate-400">{p.category}</span>}
                                            </td>
                                            {editing ? (
                                                FIELDS.map((f) => (
                                                    <td key={f} className={cx(cell, 'text-right whitespace-nowrap')}>
                                                        <input
                                                            inputMode="decimal"
                                                            value={d[f]}
                                                            onChange={(e) => set(p.id, f, e.target.value)}
                                                            onFocus={(e) => e.target.select()}
                                                            className={cx(input, Number.isNaN(n(d[f])) && 'border-red-500')}
                                                        />
                                                        {f === 'stock_quantity' && <span className="ml-1 inline-block w-8 text-left text-xs text-slate-500">{p.unit}</span>}
                                                    </td>
                                                ))
                                            ) : (
                                                <>
                                                    <td className={cx(cell, 'text-right font-mono text-xs whitespace-nowrap')}>{formatMoney(p.purchase_price)}</td>
                                                    <td className={cx(cell, 'text-right font-mono font-semibold whitespace-nowrap')}>{formatMoney(p.selling_price)}</td>
                                                    <td className={cx(cell, 'text-right font-mono whitespace-nowrap', p.stock_quantity <= 0 && 'text-red-600')}>{formatQty(p.stock_quantity, p.unit)}</td>
                                                </>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </AppLayout>
    );
}
