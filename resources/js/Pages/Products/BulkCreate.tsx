import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { UNITS } from '@/Components/ProductForm';
import { Alert, Button, Card, FormActions, LinkButton, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Category, Supplier } from '@/types';

interface Row {
    name: string;
    category_id: string;
    supplier_id: string;
    unit: string;
    purchase_price: string;
    selling_price: string;
    stock_quantity: string;
    min_stock_level: string;
}

const emptyRow = (): Row => ({ name: '', category_id: '', supplier_id: '', unit: 'dona', purchase_price: '', selling_price: '', stock_quantity: '', min_stock_level: '' });

const cell = 'h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950';

export default function ProductsBulkCreate({ categories, suppliers }: { categories: Category[]; suppliers: Supplier[] }) {
    const form = useForm<{ items: Row[] }>({ items: [emptyRow(), emptyRow(), emptyRow()] });
    const errors = form.errors as Record<string, string>;

    const update = (index: number, patch: Partial<Row>) => form.setData('items', form.data.items.map((row, i) => (i === index ? { ...row, ...patch } : row)));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            items: data.items
                .filter((row) => row.name.trim())
                .map((row) => ({
                    ...row,
                    category_id: row.category_id || null,
                    supplier_id: row.supplier_id || null,
                    purchase_price: row.purchase_price || 0,
                    selling_price: row.selling_price || 0,
                    stock_quantity: row.stock_quantity || 0,
                    min_stock_level: row.min_stock_level || 0,
                })),
        }));
        form.post(route('products.bulk-store'));
    };

    const rowError = (index: number) => Object.entries(errors).find(([key]) => key.startsWith(`items.${index}.`))?.[1];

    return (
        <AppLayout title="Ko'plab mahsulot qo'shish">
            <PageHeader title="Ko'plab mahsulot qo'shish" description="Jadvalni to'ldiring — bo'sh nomli qatorlar e'tiborga olinmaydi" back={route('products.index')} />
            {errors.error && <Alert tone="red">{errors.error}</Alert>}

            <form onSubmit={submit}>
                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[960px] text-sm">
                            <thead className="bg-slate-50 text-left text-[11px] text-slate-500 uppercase dark:bg-slate-950">
                                <tr>
                                    <th className="px-3 py-2">Nomi *</th>
                                    <th className="px-3 py-2">Kategoriya</th>
                                    <th className="px-3 py-2">Ta'minotchi</th>
                                    <th className="px-3 py-2">Birlik</th>
                                    <th className="px-3 py-2">Kirim narxi</th>
                                    <th className="px-3 py-2">Sotuv narxi</th>
                                    <th className="px-3 py-2">Qoldiq</th>
                                    <th className="px-3 py-2">Min.</th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody>
                                {form.data.items.map((row, index) => (
                                    <tr key={index} className="border-t border-slate-100 align-top dark:border-slate-800">
                                        <td className="px-3 py-2">
                                            <input className={cell} value={row.name} onChange={(e) => update(index, { name: e.target.value })} placeholder="Mahsulot nomi" />
                                            {rowError(index) && <p className="mt-1 text-xs text-red-600">{rowError(index)}</p>}
                                        </td>
                                        <td className="px-3 py-2">
                                            <select className={cell} value={row.category_id} onChange={(e) => update(index, { category_id: e.target.value })}>
                                                <option value="">—</option>
                                                {categories.map((c) => (
                                                    <option key={c.id} value={c.id}>
                                                        {c.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-3 py-2">
                                            <select className={cell} value={row.supplier_id} onChange={(e) => update(index, { supplier_id: e.target.value })}>
                                                <option value="">—</option>
                                                {suppliers.map((s) => (
                                                    <option key={s.id} value={s.id}>
                                                        {s.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="w-28 px-3 py-2">
                                            <select className={cell} value={row.unit} onChange={(e) => update(index, { unit: e.target.value })}>
                                                {UNITS.map((u) => (
                                                    <option key={u}>{u}</option>
                                                ))}
                                            </select>
                                        </td>
                                        {(['purchase_price', 'selling_price', 'stock_quantity', 'min_stock_level'] as const).map((field) => (
                                            <td key={field} className="w-32 px-3 py-2">
                                                <input type="number" min={0} step="0.01" className={`${cell} font-mono`} value={row[field]} onChange={(e) => update(index, { [field]: e.target.value })} />
                                            </td>
                                        ))}
                                        <td className="px-3 py-2">
                                            <button
                                                type="button"
                                                onClick={() => form.data.items.length > 1 && form.setData('items', form.data.items.filter((_, i) => i !== index))}
                                                className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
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
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                        <Button variant="secondary" size="sm" icon={<Plus className="size-4" />} onClick={() => form.setData('items', [...form.data.items, emptyRow()])}>
                            Qator qo'shish
                        </Button>
                        <span className="text-xs text-slate-500">{form.data.items.filter((r) => r.name.trim()).length} ta mahsulot saqlanadi</span>
                    </div>
                </Card>
                <div className="mt-5">
                    <FormActions>
                        <LinkButton href={route('products.index')}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing}>
                            Hammasini saqlash
                        </Button>
                    </FormActions>
                </div>
            </form>
        </AppLayout>
    );
}
