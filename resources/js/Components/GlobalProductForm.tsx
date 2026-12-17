import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import BrandSelect from '@/Components/BrandSelect';
import { UNITS } from '@/Components/ProductForm';
import { Button, Card, Checkbox, Field, FormActions, Input, LinkButton, Select, Textarea } from '@/Components/ui';

export interface GlobalProductData {
    id: number;
    name: string;
    sku: string | null;
    description: string | null;
    unit: string;
    barcode: string | null;
    is_active: boolean;
    brand_id: number | null;
    viscosity?: string | null;
    global_category?: { name: string } | null;
}

export interface GlobalProductDefaults {
    brand_id: number | null;
    category_id: number | null;
    category_name: string | null;
    return_to: 'brand' | 'category' | null;
}

export default function GlobalProductForm({
    product,
    categoryNames,
    brands,
    viscosityOptions = [],
    defaults,
    cancelHref,
}: {
    product?: GlobalProductData;
    categoryNames: string[];
    brands: { id: number; name: string }[];
    viscosityOptions?: string[];
    defaults?: GlobalProductDefaults;
    cancelHref?: string;
}) {
    const form = useForm({
        name: product?.name ?? '',
        category_name: product?.global_category?.name ?? defaults?.category_name ?? '',
        brand_id: product?.brand_id ?? defaults?.brand_id ?? (null as number | null),
        return_to: defaults?.return_to ?? null,
        sku: product?.sku ?? '',
        barcode: product?.barcode ?? '',
        viscosity: product?.viscosity ?? '',
        unit: product?.unit ?? 'litr',
        description: product?.description ?? '',
        is_active: product?.is_active ?? true,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (product) form.put(route('global-products.update', product.id), { preserveScroll: true });
        else form.post(route('global-products.store'));
    };

    return (
        <form onSubmit={submit}>
            <Card padded className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Nomi" error={form.errors.name} required className="sm:col-span-2">
                        <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus={!product} />
                    </Field>
                    <Field label="Kategoriya" error={form.errors.category_name} hint="Ro'yxatda bo'lmasa — yangi kategoriya avtomatik yaratiladi">
                        <Input list="global-category-names" value={form.data.category_name} onChange={(e) => form.setData('category_name', e.target.value)} />
                        <datalist id="global-category-names">
                            {categoryNames.map((name) => (
                                <option key={name} value={name} />
                            ))}
                        </datalist>
                    </Field>
                    <Field label="Brend" error={form.errors.brand_id}>
                        <BrandSelect value={form.data.brand_id} onChange={(id) => form.setData('brand_id', id)} brands={brands} />
                    </Field>
                    <Field label="Artikul (SKU)" error={form.errors.sku}>
                        <Input value={form.data.sku} onChange={(e) => form.setData('sku', e.target.value)} className="font-mono" />
                    </Field>
                    <Field label="Shtrix-kod" error={form.errors.barcode}>
                        <Input value={form.data.barcode} onChange={(e) => form.setData('barcode', e.target.value)} className="font-mono" />
                    </Field>
                    <Field label="Yopishqoqlik (SAE)" error={form.errors.viscosity} hint="Masalan: 5W-30, 10W-40 — moylar uchun, ixtiyoriy">
                        <Input list="global-viscosity-options" value={form.data.viscosity} onChange={(e) => form.setData('viscosity', e.target.value)} placeholder="5W-30" className="font-mono uppercase" />
                        <datalist id="global-viscosity-options">
                            {viscosityOptions.map((v) => (
                                <option key={v} value={v} />
                            ))}
                        </datalist>
                    </Field>
                    <Field label="Birlik" error={form.errors.unit} required>
                        <Select value={form.data.unit} onChange={(e) => form.setData('unit', e.target.value)}>
                            {[...new Set([...UNITS, form.data.unit])].map((u) => (
                                <option key={u}>{u}</option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Tavsif" error={form.errors.description} className="sm:col-span-2">
                        <Textarea value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} rows={2} />
                    </Field>
                    <Checkbox label="Faol (ustaxonalarga ko'rinadi)" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                </div>
                <FormActions>
                    <LinkButton href={cancelHref ?? route('global-products.index')}>Bekor qilish</LinkButton>
                    <Button type="submit" loading={form.processing}>
                        Saqlash
                    </Button>
                </FormActions>
            </Card>
        </form>
    );
}
