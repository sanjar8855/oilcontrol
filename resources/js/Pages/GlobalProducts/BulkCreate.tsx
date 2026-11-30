import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { UNITS } from '@/Components/ProductForm';
import { Alert, Button, Card, FormActions, LinkButton, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

interface Row {
    name: string;
    category_name: string;
    sku: string;
    unit: string;
    barcode: string;
}

const emptyRow = (): Row => ({ name: '', category_name: '', sku: '', unit: 'dona', barcode: '' });
const cell = 'h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950';

export default function GlobalProductsBulkCreate({ categoryNames }: { categoryNames: string[] }) {
    const form = useForm<{ items: Row[] }>({ items: [emptyRow(), emptyRow(), emptyRow()] });
    const errors = form.errors as Record<string, string>;
    const update = (i: number, patch: Partial<Row>) => form.setData('items', form.data.items.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({ items: data.items.filter((r) => r.name.trim()) }));
        form.post(route('global-products.bulk-store'));
    };

    return (
        <AppLayout title="Katalogga ko'plab qo'shish">
            <PageHeader title="Katalogga ko'plab qo'shish" back={route('global-products.index')} />
            {errors.error && <Alert tone="red">{errors.error}</Alert>}
            <datalist id="bulk-category-names">
                {categoryNames.map((n) => (
                    <option key={n} value={n} />
                ))}
            </datalist>
            <form onSubmit={submit}>
                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] text-sm">
                            <thead className="bg-slate-50 text-left text-[11px] text-slate-500 uppercase dark:bg-slate-950">
                                <tr>
                                    <th className="px-3 py-2">Nomi *</th>
                                    <th className="px-3 py-2">Kategoriya</th>
                                    <th className="px-3 py-2">Artikul</th>
                                    <th className="px-3 py-2">Birlik</th>
                                    <th className="px-3 py-2">Shtrix-kod</th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody>
                                {form.data.items.map((row, i) => (
                                    <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                                        <td className="px-3 py-2">
                                            <input className={cell} value={row.name} onChange={(e) => update(i, { name: e.target.value })} />
                                            {errors[`items.${i}.name`] && <p className="mt-1 text-xs text-red-600">{errors[`items.${i}.name`]}</p>}
                                        </td>
                                        <td className="px-3 py-2">
                                            <input className={cell} list="bulk-category-names" value={row.category_name} onChange={(e) => update(i, { category_name: e.target.value })} />
                                        </td>
                                        <td className="px-3 py-2">
                                            <input className={`${cell} font-mono`} value={row.sku} onChange={(e) => update(i, { sku: e.target.value })} />
                                        </td>
                                        <td className="w-28 px-3 py-2">
                                            <select className={cell} value={row.unit} onChange={(e) => update(i, { unit: e.target.value })}>
                                                {UNITS.map((u) => (
                                                    <option key={u}>{u}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-3 py-2">
                                            <input className={`${cell} font-mono`} value={row.barcode} onChange={(e) => update(i, { barcode: e.target.value })} />
                                        </td>
                                        <td className="px-3 py-2">
                                            <button
                                                type="button"
                                                onClick={() => form.data.items.length > 1 && form.setData('items', form.data.items.filter((_, idx) => idx !== i))}
                                                className="rounded p-2 text-slate-400 hover:text-red-600"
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
                    <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                        <Button variant="secondary" size="sm" icon={<Plus className="size-4" />} onClick={() => form.setData('items', [...form.data.items, emptyRow()])}>
                            Qator qo'shish
                        </Button>
                    </div>
                </Card>
                <div className="mt-5">
                    <FormActions>
                        <LinkButton href={route('global-products.index')}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing}>
                            Hammasini saqlash
                        </Button>
                    </FormActions>
                </div>
            </form>
        </AppLayout>
    );
}
