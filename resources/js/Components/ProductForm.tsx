import { useForm } from '@inertiajs/react';
import SearchSelect from '@/Components/SearchSelect';
import type { FormEvent } from 'react';
import { Alert, Button, Card, CardHeader, Checkbox, cx, Field, FormActions, Input, LinkButton, Select, Textarea } from '@/Components/ui';
import { formatMoney, num } from '@/lib/format';
import type { Category, Product, Supplier } from '@/types';

export const UNITS = ['dona', 'litr', 'kg', 'metr', 'komplekt'];

const str = (value: unknown) => (value === null || value === undefined ? '' : String(num(value as string)));

/**
 * Mahsulot qo'shish/tahrirlash. UZS yoki USD (kurs bilan) narx, realizatsiya (konsignatsiya),
 * boshlang'ich qoldiq faqat yaratishda — keyin qoldiq faqat kirim/chiqim orqali o'zgaradi (FIFO).
 */
export default function ProductForm({
    product,
    categories,
    suppliers,
    globalCategoryNames = [],
    brandNames = [],
}: {
    product?: Product & { global_product?: { brand?: { name: string } | null } | null };
    categories: Pick<Category, 'id' | 'name' | 'type'>[];
    suppliers: Pick<Supplier, 'id' | 'name'>[];
    globalCategoryNames?: string[];
    brandNames?: string[];
}) {
    const isEdit = !!product;
    const productCategories = categories.filter((c) => !c.type || c.type === 'product');
    // Ro'yxat: global kategoriyalar + ustaxonaning o'z kategoriyalari. Yo'q bo'lsa — qo'lda yoziladi va globalga qo'shiladi.
    const categorySuggestions = [...new Set([...globalCategoryNames, ...productCategories.map((c) => c.name)])].sort((a, b) => a.localeCompare(b));
    const form = useForm({
        name: product?.name ?? '',
        category_name: product?.category_id ? (productCategories.find((c) => c.id === product.category_id)?.name ?? product.category?.name ?? '') : '',
        brand_name: product?.global_product?.brand?.name ?? '',
        supplier_id: product?.supplier_id ? String(product.supplier_id) : '',
        sku: product?.sku ?? '',
        barcode: product?.barcode ?? '',
        description: product?.description ?? '',
        unit: product?.unit ?? 'dona',
        currency: (product?.currency ?? 'UZS') as 'UZS' | 'USD',
        exchange_rate: str(product?.exchange_rate) || '12850',
        purchase_price_uzs: str(product?.purchase_price_uzs ?? product?.purchase_price),
        selling_price_uzs: str(product?.selling_price_uzs ?? product?.selling_price),
        purchase_price_usd: str(product?.purchase_price_usd),
        selling_price_usd: str(product?.selling_price_usd),
        is_consignment: product?.is_consignment ?? false,
        consignment_percentage: str(product?.consignment_percentage),
        stock_quantity: '0',
        min_stock_level: str(product?.min_stock_level) || '0',
        is_active: product?.is_active ?? true,
        track_inventory: product?.track_inventory ?? true,
    });

    const d = form.data;
    const rate = num(d.exchange_rate);
    const purchaseUzs = d.currency === 'USD' ? num(d.purchase_price_usd) * rate : num(d.purchase_price_uzs);
    const sellingUzs = d.currency === 'USD' ? num(d.selling_price_usd) * rate : num(d.selling_price_uzs);
    const margin = sellingUzs > 0 ? ((sellingUzs - purchaseUzs) / sellingUzs) * 100 : 0;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => {
            const payload: Record<string, unknown> = {
                ...data,
                category_name: data.category_name.trim() || null,
                brand_name: data.brand_name.trim() || null,
                supplier_id: data.supplier_id || null,
                consignment_percentage: data.is_consignment ? num(data.consignment_percentage) : null,
                exchange_rate: data.currency === 'USD' ? rate : null,
                // Kassa va hisobotlar so'mda ishlaydi — USD narxdan so'm ekvivalentini ham saqlaymiz
                purchase_price_uzs: Math.round(purchaseUzs * 100) / 100,
                selling_price_uzs: Math.round(sellingUzs * 100) / 100,
                purchase_price_usd: data.currency === 'USD' ? num(data.purchase_price_usd) : null,
                selling_price_usd: data.currency === 'USD' ? num(data.selling_price_usd) : null,
                purchase_price: Math.round(purchaseUzs * 100) / 100,
                selling_price: Math.round(sellingUzs * 100) / 100,
                stock_quantity: num(data.stock_quantity),
                min_stock_level: num(data.min_stock_level),
            };
            if (isEdit) delete payload.stock_quantity;
            return payload;
        });
        if (product) form.put(route('products.update', product.id));
        else form.post(route('products.store'));
    };

    const serverError = (form.errors as Record<string, string>).error;

    return (
        <form onSubmit={submit} className="space-y-6">
            {serverError && <Alert tone="red">{serverError}</Alert>}

            <Card>
                <CardHeader title="Asosiy ma'lumotlar" />
                <div className="grid gap-5 p-5 sm:grid-cols-2">
                    <Field label="Nomi" error={form.errors.name} required className="sm:col-span-2">
                        <Input value={d.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="Shell Helix HX7 10W-40 (quyma)" required autoFocus />
                    </Field>
                    <Field label="Kategoriya" error={form.errors.category_name} hint="Yangi yozilgani global katalogga ham qo'shiladi">
                        <SearchSelect value={d.category_name} onChange={(v) => form.setData('category_name', v)} options={categorySuggestions} placeholder="Tanlanmagan" />
                    </Field>
                    <Field label="Brend" error={form.errors.brand_name} hint="Yangi yozilgani global brendlarga ham qo'shiladi">
                        <SearchSelect value={d.brand_name} onChange={(v) => form.setData('brand_name', v)} options={brandNames} placeholder="Tanlanmagan" />
                    </Field>
                    <Field label="Ta'minotchi" error={form.errors.supplier_id}>
                        <Select value={d.supplier_id} onChange={(e) => form.setData('supplier_id', e.target.value)}>
                            <option value="">Tanlanmagan</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Artikul (SKU)" error={form.errors.sku}>
                        <Input value={d.sku} onChange={(e) => form.setData('sku', e.target.value)} className="font-mono" />
                    </Field>
                    <Field label="Shtrix-kod" error={form.errors.barcode}>
                        <Input value={d.barcode} onChange={(e) => form.setData('barcode', e.target.value)} className="font-mono" />
                    </Field>
                    <Field label="O'lchov birligi" error={form.errors.unit} required>
                        <Select value={d.unit} onChange={(e) => form.setData('unit', e.target.value)}>
                            {[...new Set([...UNITS, d.unit])].map((unit) => (
                                <option key={unit}>{unit}</option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Tavsif" error={form.errors.description} className="sm:col-span-2">
                        <Textarea value={d.description} onChange={(e) => form.setData('description', e.target.value)} rows={2} />
                    </Field>
                </div>
            </Card>

            <Card>
                <CardHeader
                    title="Narx"
                    actions={
                        <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
                            {(['UZS', 'USD'] as const).map((currency) => (
                                <button
                                    key={currency}
                                    type="button"
                                    onClick={() => form.setData('currency', currency)}
                                    className={cx('rounded-md px-3 py-1 font-semibold', d.currency === currency ? 'bg-white shadow-2xs dark:bg-slate-950' : 'text-slate-500')}
                                >
                                    {currency === 'UZS' ? "So'm" : 'Dollar ($)'}
                                </button>
                            ))}
                        </div>
                    }
                />
                <div className="grid gap-5 p-5 sm:grid-cols-3">
                    {d.currency === 'USD' ? (
                        <>
                            <Field label="Dollar kursi" error={form.errors.exchange_rate} required>
                                <Input type="number" min={1} value={d.exchange_rate} onChange={(e) => form.setData('exchange_rate', e.target.value)} className="font-mono" />
                            </Field>
                            <Field label="Kirim narxi ($)" error={form.errors.purchase_price_usd} hint={`≈ ${formatMoney(purchaseUzs)}`}>
                                <Input type="number" min={0} step="0.01" value={d.purchase_price_usd} onChange={(e) => form.setData('purchase_price_usd', e.target.value)} className="font-mono" />
                            </Field>
                            <Field label="Sotuv narxi ($)" error={form.errors.selling_price_usd} hint={`≈ ${formatMoney(sellingUzs)}`}>
                                <Input type="number" min={0} step="0.01" value={d.selling_price_usd} onChange={(e) => form.setData('selling_price_usd', e.target.value)} className="font-mono" />
                            </Field>
                        </>
                    ) : (
                        <>
                            <Field label="Kirim narxi (so'm)" error={form.errors.purchase_price_uzs} hint={isEdit ? "FIFO partiyalar bo'yicha avtomatik yangilanadi" : undefined}>
                                <Input type="number" min={0} value={d.purchase_price_uzs} onChange={(e) => form.setData('purchase_price_uzs', e.target.value)} className="font-mono" />
                            </Field>
                            <Field label="Sotuv narxi (so'm)" error={form.errors.selling_price_uzs}>
                                <Input type="number" min={0} value={d.selling_price_uzs} onChange={(e) => form.setData('selling_price_uzs', e.target.value)} className="font-mono" />
                            </Field>
                        </>
                    )}
                    <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                        <div className="text-xs text-slate-500">Ustama</div>
                        <div className={cx('font-mono text-lg font-bold', margin >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                            {formatMoney(sellingUzs - purchaseUzs)} <span className="text-sm">({margin.toFixed(1)}%)</span>
                        </div>
                    </div>
                    <div className="space-y-3 sm:col-span-3">
                        <Checkbox label="Realizatsiya (konsignatsiya) — sotilgandan keyin ta'minotchiga to'lanadi" checked={d.is_consignment} onChange={(e) => form.setData('is_consignment', e.target.checked)} />
                        {d.is_consignment && (
                            <Field label="Realizatsiya foizi (%)" error={form.errors.consignment_percentage} className="max-w-xs">
                                <Input type="number" min={0} max={100} value={d.consignment_percentage} onChange={(e) => form.setData('consignment_percentage', e.target.value)} />
                            </Field>
                        )}
                    </div>
                </div>
            </Card>

            <Card>
                <CardHeader title="Ombor" />
                <div className="grid gap-5 p-5 sm:grid-cols-2">
                    {!isEdit && (
                        <Field label={`Boshlang'ich qoldiq (${d.unit})`} error={form.errors.stock_quantity} hint="Kasr son mumkin: masalan 20.5 litr">
                            <Input type="number" min={0} step="0.01" value={d.stock_quantity} onChange={(e) => form.setData('stock_quantity', e.target.value)} className="font-mono" />
                        </Field>
                    )}
                    <Field label={`Minimal qoldiq (${d.unit})`} error={form.errors.min_stock_level} hint="Shundan kam qolsa — ogohlantirish">
                        <Input type="number" min={0} step="0.01" value={d.min_stock_level} onChange={(e) => form.setData('min_stock_level', e.target.value)} className="font-mono" />
                    </Field>
                    <div className="flex flex-col gap-3 sm:col-span-2">
                        <Checkbox label="Ombor qoldig'ini kuzatish" checked={d.track_inventory} onChange={(e) => form.setData('track_inventory', e.target.checked)} />
                        <Checkbox label="Faol (kassada ko'rinadi)" checked={d.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                    </div>
                </div>
            </Card>

            <FormActions>
                <LinkButton href={product ? route('products.show', product.id) : route('products.index')}>Bekor qilish</LinkButton>
                <Button type="submit" loading={form.processing}>
                    Saqlash
                </Button>
            </FormActions>
        </form>
    );
}
