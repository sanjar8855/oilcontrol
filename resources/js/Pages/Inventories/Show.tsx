import { router } from '@inertiajs/react';
import { CheckCheck, Save, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Button, Card, confirmDelete, cx, EmptyState, PageHeader, ProgressBar, StatCard } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDateTime, formatMoney, formatNumber, num } from '@/lib/format';
import type { Branch, Num, Product, User } from '@/types';

interface Item {
    id: number;
    system_quantity: Num;
    counted_quantity: Num | null;
    notes: string | null;
    product: (Product & { category?: { name: string } | null }) | null;
}

interface Inventory {
    id: number;
    status: 'draft' | 'completed';
    started_at: string;
    completed_at: string | null;
    notes: string | null;
    branch: Branch | null;
    user: User | null;
    items: Item[];
}

interface Row {
    id: number;
    name: string;
    category: string;
    unit: string;
    cost: number;
    system: number;
    counted: string;
    notes: string;
}

export default function InventoriesShow({ inventory }: { inventory: Inventory }) {
    const isDraft = inventory.status === 'draft';
    const [rows, setRows] = useState<Row[]>(() =>
        inventory.items.map((item) => ({
            id: item.id,
            name: item.product?.name ?? '—',
            category: item.product?.category?.name ?? '',
            unit: item.product?.unit ?? '',
            cost: num(item.product?.purchase_price_uzs ?? item.product?.purchase_price),
            system: num(item.system_quantity),
            counted: item.counted_quantity === null ? '' : String(num(item.counted_quantity)),
            notes: item.notes ?? '',
        })),
    );
    const [saving, setSaving] = useState(false);
    const [filter, setFilter] = useState<'all' | 'pending' | 'diff'>('all');

    const counted = rows.filter((r) => r.counted !== '').length;
    const diffValue = rows.reduce((sum, r) => (r.counted === '' ? sum : sum + (num(r.counted) - r.system) * r.cost), 0);
    const percent = rows.length ? Math.round((counted / rows.length) * 100) : 0;

    const visible = useMemo(
        () =>
            rows.filter((r) => {
                if (filter === 'pending') return r.counted === '';
                if (filter === 'diff') return r.counted !== '' && Math.abs(num(r.counted) - r.system) > 0.001;
                return true;
            }),
        [rows, filter],
    );

    const update = (id: number, patch: Partial<Row>) => setRows((current) => current.map((r) => (r.id === id ? { ...r, ...patch } : r)));

    const save = (onSuccess?: () => void) => {
        setSaving(true);
        router.put(
            route('inventories.update', inventory.id),
            { items: rows.map((r) => ({ id: r.id, counted_quantity: r.counted === '' ? null : num(r.counted), notes: r.notes || null })) },
            { preserveScroll: true, onSuccess, onFinish: () => setSaving(false) },
        );
    };

    const complete = () => {
        if (!window.confirm("Inventarizatsiyani yakunlaysizmi? Sanalgan mahsulotlar qoldig'i tizimda yangilanadi va bu amalni qaytarib bo'lmaydi.")) return;
        // Avval oxirgi kiritilganlarni saqlaymiz, keyin yakunlaymiz
        save(() => router.post(route('inventories.complete', inventory.id)));
    };

    return (
        <AppLayout title="Inventarizatsiya">
            <PageHeader
                title={
                    <span className="flex flex-wrap items-center gap-3">
                        Inventarizatsiya — {formatDateTime(inventory.started_at)}
                        {isDraft ? <Badge tone="amber">Qoralama</Badge> : <Badge tone="emerald">Yakunlangan</Badge>}
                    </span>
                }
                description={`${inventory.branch?.name ?? 'Barcha filiallar'} · Boshlagan: ${inventory.user?.name ?? '—'}${inventory.completed_at ? ` · Yakunlangan: ${formatDateTime(inventory.completed_at)}` : ''}`}
                back={route('inventories.index')}
                actions={
                    isDraft && (
                        <>
                            <Button variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => confirmDelete(route('inventories.destroy', inventory.id), "Bu inventarizatsiyani butunlay o'chirmoqchimisiz?")}>
                                O'chirish
                            </Button>
                            <Button variant="secondary" icon={<Save className="size-4" />} loading={saving} onClick={() => save()}>
                                Saqlash
                            </Button>
                            <Button variant="success" icon={<CheckCheck className="size-4" />} onClick={complete} disabled={saving || counted === 0}>
                                Yakunlash
                            </Button>
                        </>
                    )
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Card className="p-4">
                    <div className="text-xs text-slate-500">Sanaldi</div>
                    <div className="mt-1 font-mono text-2xl font-bold">
                        {counted} / {rows.length}
                    </div>
                    <div className="mt-2">
                        <ProgressBar value={percent} tone={percent === 100 ? 'emerald' : 'amber'} />
                    </div>
                </Card>
                <StatCard label="Farqi bor pozitsiyalar" value={rows.filter((r) => r.counted !== '' && Math.abs(num(r.counted) - r.system) > 0.001).length} />
                <StatCard label="Farq qiymati (kirim narxida)" value={`${diffValue >= 0 ? '+' : '−'}${formatMoney(Math.abs(diffValue))}`} tone={diffValue < 0 ? 'red' : diffValue > 0 ? 'emerald' : 'slate'} />
            </div>

            {inventory.notes && <Card padded className="text-sm">Izoh: {inventory.notes}</Card>}

            <Card className="overflow-hidden">
                <div className="flex gap-1 border-b border-slate-200 p-2 text-xs dark:border-slate-800">
                    {(
                        [
                            ['all', 'Barchasi'],
                            ['pending', 'Sanalmagan'],
                            ['diff', 'Farqi borlar'],
                        ] as const
                    ).map(([key, label]) => (
                        <button key={key} type="button" onClick={() => setFilter(key)} className={cx('rounded-md px-3 py-1.5 font-semibold', filter === key ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800')}>
                            {label}
                        </button>
                    ))}
                </div>
                {visible.length === 0 ? (
                    <EmptyState title="Bu ro'yxat bo'sh" />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-sm">
                            <thead className="bg-slate-50 text-left text-[11px] text-slate-500 uppercase dark:bg-slate-950">
                                <tr>
                                    <th className="px-4 py-2">Mahsulot</th>
                                    <th className="px-4 py-2 text-right">Tizimda</th>
                                    <th className="px-4 py-2">Sanalgan</th>
                                    <th className="px-4 py-2 text-right">Farq</th>
                                    <th className="px-4 py-2">Izoh</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visible.map((row) => {
                                    const diff = row.counted === '' ? null : num(row.counted) - row.system;
                                    return (
                                        <tr key={row.id} className="border-t border-slate-100 dark:border-slate-800">
                                            <td className="px-4 py-2">
                                                <div className="font-semibold">{row.name}</div>
                                                <div className="text-[11px] text-slate-500">{row.category}</div>
                                            </td>
                                            <td className="px-4 py-2 text-right font-mono">
                                                {formatNumber(row.system, 2)} {row.unit}
                                            </td>
                                            <td className="w-36 px-4 py-2">
                                                {isDraft ? (
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        value={row.counted}
                                                        onChange={(e) => update(row.id, { counted: e.target.value })}
                                                        className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 font-mono focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                                                    />
                                                ) : (
                                                    <span className="font-mono">{row.counted === '' ? '—' : formatNumber(row.counted, 2)}</span>
                                                )}
                                            </td>
                                            <td className={cx('px-4 py-2 text-right font-mono font-bold', diff === null ? 'text-slate-400' : diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-red-600' : 'text-slate-500')}>
                                                {diff === null ? '—' : `${diff > 0 ? '+' : ''}${formatNumber(diff, 2)}`}
                                            </td>
                                            <td className="px-4 py-2">
                                                {isDraft ? (
                                                    <input
                                                        value={row.notes}
                                                        onChange={(e) => update(row.id, { notes: e.target.value })}
                                                        className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                                                    />
                                                ) : (
                                                    <span className="text-xs text-slate-500">{row.notes || '—'}</span>
                                                )}
                                            </td>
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
