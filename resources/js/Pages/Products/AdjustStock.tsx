import { useForm } from '@inertiajs/react';
import { ArrowDownToLine, ArrowUpFromLine, Scale } from 'lucide-react';
import type { FormEvent } from 'react';
import { Alert, Button, Card, cx, Field, FormActions, Input, LinkButton, PageHeader, Select, Textarea } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney, formatQty, num } from '@/lib/format';
import type { Product, Supplier } from '@/types';

const TYPES = [
    { value: 'in', label: 'Kirim', hint: "Sotib olish — yangi FIFO partiya ochiladi", icon: ArrowDownToLine },
    { value: 'out', label: 'Chiqim', hint: 'Ishlatish yoki hisobdan chiqarish', icon: ArrowUpFromLine },
    { value: 'adjustment', label: 'Tuzatish', hint: "Qoldiqni aniq songa o'rnatish", icon: Scale },
] as const;

export default function ProductsAdjustStock({ product, suppliers }: { product: Product; suppliers: Pick<Supplier, 'id' | 'name'>[] }) {
    const form = useForm({
        type: 'in' as 'in' | 'out' | 'adjustment',
        quantity: '1',
        unit_price: String(num(product.purchase_price_uzs ?? product.purchase_price)),
        supplier_id: product.supplier_id ? String(product.supplier_id) : '',
        reason: '',
        notes: '',
    });

    const current = num(product.stock_quantity);
    const qty = num(form.data.quantity);
    const next = form.data.type === 'in' ? current + qty : form.data.type === 'out' ? current - qty : qty;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            quantity: num(data.quantity),
            unit_price: num(data.unit_price),
            unit_price_uzs: num(data.unit_price),
            currency: 'UZS',
            supplier_id: data.type === 'in' && data.supplier_id ? data.supplier_id : null,
        }));
        form.post(route('products.process-stock-adjustment', product.id));
    };

    const serverError = (form.errors as Record<string, string>).error;

    return (
        <AppLayout title={`Kirim / chiqim — ${product.name}`}>
            <PageHeader title="Ombor harakati" description={product.name} back={route('products.show', product.id)} />

            <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
                <Card padded className="space-y-5 lg:col-span-2">
                    {serverError && <Alert tone="red">{serverError}</Alert>}
                    <div className="grid gap-2 sm:grid-cols-3">
                        {TYPES.map(({ value, label, hint, icon: Icon }) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => form.setData('type', value)}
                                className={cx(
                                    'rounded-xl border p-3 text-left transition-colors',
                                    form.data.type === value ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/10' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700',
                                )}
                            >
                                <Icon className="size-5 text-amber-600" />
                                <div className="mt-1 text-sm font-bold">{label}</div>
                                <div className="text-[11px] text-slate-500">{hint}</div>
                            </button>
                        ))}
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label={form.data.type === 'adjustment' ? `Yangi qoldiq (${product.unit})` : `Miqdor (${product.unit})`} error={form.errors.quantity} required>
                            <Input type="number" min={0.01} step="0.01" value={form.data.quantity} onChange={(e) => form.setData('quantity', e.target.value)} className="font-mono font-bold" required />
                        </Field>
                        {form.data.type === 'in' && (
                            <Field label="Birlik kirim narxi (so'm)" error={form.errors.unit_price} hint={`Jami: ${formatMoney(qty * num(form.data.unit_price))}`}>
                                <Input type="number" min={0} value={form.data.unit_price} onChange={(e) => form.setData('unit_price', e.target.value)} className="font-mono" />
                            </Field>
                        )}
                        {form.data.type === 'in' && (
                            <Field label="Ta'minotchi" error={form.errors.supplier_id} hint="Tanlansa — ta'minotchi qarziga yoziladi" className="sm:col-span-2">
                                <Select value={form.data.supplier_id} onChange={(e) => form.setData('supplier_id', e.target.value)}>
                                    <option value="">Tanlanmagan (naqd xarid)</option>
                                    {suppliers.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        )}
                        <Field label="Sabab" error={form.errors.reason} className="sm:col-span-2">
                            <Input value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} placeholder="Masalan: yangi partiya, singan, inventarizatsiya" />
                        </Field>
                        <Field label="Izoh" error={form.errors.notes} className="sm:col-span-2">
                            <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} rows={2} />
                        </Field>
                    </div>

                    <FormActions>
                        <LinkButton href={route('products.show', product.id)}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing} disabled={next < 0}>
                            Saqlash
                        </Button>
                    </FormActions>
                </Card>

                <Card padded className="h-fit space-y-3">
                    <div className="text-xs text-slate-500">Hozirgi qoldiq</div>
                    <div className="font-mono text-2xl font-bold">{formatQty(current, product.unit)}</div>
                    <div className="text-xs text-slate-500">Keyin bo'ladi</div>
                    <div className={cx('font-mono text-2xl font-bold', next < 0 ? 'text-red-600' : 'text-emerald-600')}>{formatQty(next, product.unit)}</div>
                    {next < 0 && <Alert tone="red">Qoldiq manfiy bo'lib qoladi — miqdorni kamaytiring.</Alert>}
                </Card>
            </form>
        </AppLayout>
    );
}
