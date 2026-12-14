import { ArrowDownToLine, BookOpen, ClipboardCheck, FolderTree, ListPlus, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatMoney, formatQty, num } from '@/lib/format';
import type { Category, Product, Supplier } from '@/types';
import { str } from '../../form';
import { useAction, usePage, usePaged } from '../../lib/hooks';
import { useNav } from '../../lib/nav';
import { confirmAsk } from '../../lib/telegram';
import { Badge, Button, Empty, Gate, IconButton, Info, LoadMore, Row, Screen, SearchBar, Section, Segmented, Sheet } from '../../ui';
import FormScreen from '../FormScreen';

type Paged<T> = { data: T[]; current_page: number; last_page: number; total: number };
type Stock = '' | 'low' | 'out';

export const UNITS: [string, string][] = ['dona', 'litr', 'kg', 'metr', 'komplekt'].map((u) => [u, u]);

export function stockBadge(p: Pick<Product, 'stock_quantity' | 'min_stock_level' | 'unit'>) {
    const q = num(p.stock_quantity);
    if (q <= 0) return <Badge tone="red">tugagan</Badge>;
    if (q <= num(p.min_stock_level)) return <Badge tone="amber">{formatQty(q, p.unit)}</Badge>;
    return <span className="text-xs text-slate-500">{formatQty(q, p.unit)}</span>;
}

export function Products() {
    const nav = useNav();
    const [search, setSearch] = useState('');
    const [stock, setStock] = useState<Stock>('');
    const [menu, setMenu] = useState(false);
    const params: Record<string, unknown> = {};
    if (search) params.search = search;
    if (stock) params.stock_status = stock;
    const list = usePaged<Product, { products: Paged<Product> }>(route('products.index'), params, (p) => p.products);

    const go = (name: string) => (setMenu(false), nav.push(name));

    return (
        <Screen
            title="Mahsulotlar"
            action={
                <IconButton onClick={() => setMenu(true)} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <SearchBar value={search} onChange={setSearch} placeholder="Nomi, artikul yoki shtrix-kod…" />
            <Segmented<Stock>
                value={stock}
                onChange={setStock}
                options={[
                    ['', 'Hammasi'],
                    ['low', 'Kam qolgan'],
                    ['out', 'Tugagan'],
                ]}
            />
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty icon={<Package className="size-6" />} text="Mahsulot topilmadi">
                            <Button onClick={() => setMenu(true)}>Mahsulot qo'shish</Button>
                        </Empty>
                    ) : (
                        <Section>
                            {list.items.map((p) => (
                                <Row
                                    key={p.id}
                                    title={p.name}
                                    subtitle={[p.category?.name, p.sku].filter(Boolean).join(' · ') || undefined}
                                    right={formatMoney(p.selling_price_uzs ?? p.selling_price)}
                                    rightSub={stockBadge(p)}
                                    onClick={() => nav.push('productShow', { id: p.id })}
                                />
                            ))}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />

            <Sheet open={menu} onClose={() => setMenu(false)} title="Mahsulotlar">
                <Section>
                    <Row icon={<Plus className="size-4" />} title="Yangi mahsulot" onClick={() => go('productForm')} />
                    <Row icon={<BookOpen className="size-4" />} title="Katalogdan qo'shish" subtitle="Tayyor ro'yxatdan tanlash" onClick={() => go('catalog')} />
                    <Row icon={<ListPlus className="size-4" />} title="Ommaviy qo'shish" subtitle="Bir nechta mahsulot birdaniga" onClick={() => go('bulkCreate')} />
                    <Row icon={<ClipboardCheck className="size-4" />} title="Inventarizatsiya" onClick={() => go('inventories')} />
                    <Row icon={<FolderTree className="size-4" />} title="Kategoriyalar" onClick={() => go('categories')} />
                </Section>
            </Sheet>
        </Screen>
    );
}

type ShowProps = {
    product: Product & { inventory_transactions?: { id: number; type: string; quantity: string; created_at: string; notes: string | null; reason?: string | null }[] };
    fifoBatches: { id: number; quantity: string; remaining_quantity: string; unit_cost_uzs: string; created_at: string; notes: string | null }[];
};

const TX_LABELS: Record<string, string> = { in: 'Kirim', out: 'Chiqim', adjustment: 'Tuzatish', sale: 'Sotuv', return: 'Qaytarish' };

export function ProductShow({ id }: { id: number }) {
    const nav = useNav();
    const action = useAction();
    const state = usePage<ShowProps>(route('products.show', id));
    const remove = async () => {
        if (await confirmAsk("Mahsulotni o'chirmoqchimisiz?")) await action('delete', route('products.destroy', id));
    };

    return (
        <Screen
            title="Mahsulot"
            action={
                <>
                    <IconButton onClick={() => nav.push('productForm', { id })} label="Tahrirlash">
                        <Pencil className="size-5" />
                    </IconButton>
                    <IconButton onClick={remove} label="O'chirish">
                        <Trash2 className="size-5 text-red-500" />
                    </IconButton>
                </>
            }
        >
            <Gate state={state}>
                {({ product: p, fifoBatches }) => (
                    <>
                        <div className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
                            <p className="text-lg font-bold">{p.name}</p>
                            <p className="text-sm text-slate-500">{[p.category?.name, p.supplier?.name].filter(Boolean).join(' · ')}</p>
                            <div className="mt-3 flex items-end justify-between">
                                <div>
                                    <p className="text-xs text-slate-500">Qoldiq</p>
                                    <p className="text-2xl font-bold [font-variant-numeric:tabular-nums]">{formatQty(p.stock_quantity, p.unit)}</p>
                                </div>
                                {stockBadge(p)}
                            </div>
                        </div>
                        <Button icon={<ArrowDownToLine className="size-5" />} onClick={() => nav.push('adjustStock', { id })}>
                            Kirim / chiqim
                        </Button>
                        <Section>
                            <Info
                                items={[
                                    ['Sotuv narxi', formatMoney(p.selling_price_uzs ?? p.selling_price)],
                                    ['Kirim narxi', formatMoney(p.purchase_price_uzs ?? p.purchase_price)],
                                    ['Dollarda', p.currency === 'USD' ? `$${num(p.selling_price_usd)} (kurs ${num(p.exchange_rate)})` : null],
                                    ['Minimal qoldiq', formatQty(p.min_stock_level, p.unit)],
                                    ['Artikul', p.sku],
                                    ['Shtrix-kod', p.barcode],
                                    ['Konsignatsiya', p.is_consignment ? `${num(p.consignment_percentage)}%` : null],
                                    ['Holat', p.is_active ? 'Faol' : 'Nofaol'],
                                ]}
                            />
                        </Section>
                        {fifoBatches.length > 0 && (
                            <Section title="Partiyalar (FIFO)">
                                {fifoBatches.map((b) => (
                                    <Row key={b.id} title={`${formatQty(b.remaining_quantity, p.unit)} / ${formatQty(b.quantity, p.unit)}`} subtitle={formatDate(b.created_at)} right={formatMoney(b.unit_cost_uzs)} />
                                ))}
                            </Section>
                        )}
                        {(p.inventory_transactions ?? []).length > 0 && (
                            <Section title="Harakatlar">
                                {(p.inventory_transactions ?? []).slice(0, 20).map((t) => (
                                    <Row key={t.id} title={TX_LABELS[t.type] ?? t.type} subtitle={[formatDate(t.created_at), t.reason ?? t.notes].filter(Boolean).join(' · ')} right={formatQty(t.quantity, p.unit)} />
                                ))}
                            </Section>
                        )}
                    </>
                )}
            </Gate>
        </Screen>
    );
}

type FormProps = {
    product?: Product & { category?: { name: string } | null; global_product?: { brand?: { name: string } | null } | null };
    categories: Pick<Category, 'id' | 'name' | 'type'>[];
    suppliers: Pick<Supplier, 'id' | 'name'>[];
    globalCategoryNames?: string[];
    brandNames?: string[];
};

export function ProductForm({ id }: { id?: number }) {
    return (
        <FormScreen<Record<string, unknown>, FormProps>
            title={id ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'}
            load={id ? route('products.edit', id) : route('products.create')}
            method={id ? 'put' : 'post'}
            url={id ? route('products.update', id) : route('products.store')}
            initial={({ product: p }) => ({
                name: str(p?.name),
                category_name: str(p?.category?.name),
                brand_name: str(p?.global_product?.brand?.name),
                supplier_id: str(p?.supplier_id),
                unit: p?.unit ?? 'dona',
                currency: p?.currency ?? 'UZS',
                exchange_rate: str(p?.exchange_rate) || '12850',
                purchase_price_uzs: str(p?.purchase_price_uzs ?? p?.purchase_price),
                selling_price_uzs: str(p?.selling_price_uzs ?? p?.selling_price),
                purchase_price_usd: str(p?.purchase_price_usd),
                selling_price_usd: str(p?.selling_price_usd),
                stock_quantity: '0',
                min_stock_level: str(p?.min_stock_level) || '0',
                sku: str(p?.sku),
                barcode: str(p?.barcode),
                description: str(p?.description),
                is_consignment: p?.is_consignment ?? false,
                consignment_percentage: str(p?.consignment_percentage),
                track_inventory: p?.track_inventory ?? true,
                is_active: p?.is_active ?? true,
            })}
            fields={(p, d) => {
                const unit = String(d.unit);
                return [
                    { name: 'name', label: 'Nomi', required: true },
                    {
                        name: 'category_name',
                        label: 'Kategoriya',
                        hint: "Yangi yozilgani global katalogga ham qo'shiladi",
                        suggestions: [...new Set([...(p.globalCategoryNames ?? []), ...p.categories.filter((c) => !c.type || c.type === 'product').map((c) => c.name)])].sort((a, b) => a.localeCompare(b)),
                    },
                    { name: 'brand_name', label: 'Brend', hint: "Yangi yozilgani global brendlarga ham qo'shiladi", suggestions: p.brandNames ?? [] },
                    { name: 'supplier_id', label: "Ta'minotchi", type: 'select', empty: '—', options: p.suppliers.map((s) => [s.id, s.name]) },
                    { name: 'unit', label: "O'lchov birligi", type: 'select', options: UNITS.some(([u]) => u === unit) ? UNITS : [[unit, unit], ...UNITS] },
                    { name: 'currency', label: 'Valyuta', type: 'select', options: [['UZS', "So'm"], ['USD', 'Dollar']] },
                    { name: 'exchange_rate', label: 'Dollar kursi', type: 'number', show: (x) => x.currency === 'USD' },
                    { name: 'purchase_price_usd', label: 'Kirim narxi ($)', type: 'number', show: (x) => x.currency === 'USD' },
                    { name: 'selling_price_usd', label: 'Sotuv narxi ($)', type: 'number', show: (x) => x.currency === 'USD' },
                    { name: 'purchase_price_uzs', label: "Kirim narxi (so'm)", type: 'number', show: (x) => x.currency !== 'USD' },
                    { name: 'selling_price_uzs', label: "Sotuv narxi (so'm)", type: 'number', show: (x) => x.currency !== 'USD' },
                    { name: 'stock_quantity', label: `Boshlang'ich qoldiq (${unit})`, type: 'number', show: () => !id },
                    { name: 'min_stock_level', label: `Minimal qoldiq (${unit})`, type: 'number', hint: 'Shundan kam qolsa — ogohlantirish' },
                    { name: 'sku', label: 'Artikul (SKU)' },
                    { name: 'barcode', label: 'Shtrix-kod' },
                    { name: 'description', label: 'Tavsif', type: 'textarea' },
                    { name: 'is_consignment', label: 'Konsignatsiya (realizatsiya)', type: 'toggle', hint: "Sotilgandan keyin ta'minotchiga to'lanadi" },
                    { name: 'consignment_percentage', label: 'Realizatsiya foizi (%)', type: 'number', show: (x) => !!x.is_consignment },
                    { name: 'track_inventory', label: "Ombor qoldig'ini kuzatish", type: 'toggle' },
                    { name: 'is_active', label: "Faol (kassada ko'rinadi)", type: 'toggle' },
                ];
            }}
            payload={(d) => {
                // Saytdagi ProductForm bilan bir xil: kassa so'mda ishlaydi — USD'dan so'm ekvivalenti ham yuboriladi
                const usd = d.currency === 'USD';
                const rate = num(d.exchange_rate as string);
                const buy = usd ? num(d.purchase_price_usd as string) * rate : num(d.purchase_price_uzs as string);
                const sell = usd ? num(d.selling_price_usd as string) * rate : num(d.selling_price_uzs as string);
                const round = (v: number) => Math.round(v * 100) / 100;
                const out: Record<string, unknown> = {
                    ...d,
                    category_name: String(d.category_name ?? '').trim() || null,
                    brand_name: String(d.brand_name ?? '').trim() || null,
                    supplier_id: d.supplier_id || null,
                    consignment_percentage: d.is_consignment ? num(d.consignment_percentage as string) : null,
                    exchange_rate: usd ? rate : null,
                    purchase_price_uzs: round(buy),
                    selling_price_uzs: round(sell),
                    purchase_price_usd: usd ? num(d.purchase_price_usd as string) : null,
                    selling_price_usd: usd ? num(d.selling_price_usd as string) : null,
                    purchase_price: round(buy),
                    selling_price: round(sell),
                    stock_quantity: num(d.stock_quantity as string),
                    min_stock_level: num(d.min_stock_level as string),
                    sku: d.sku || null,
                    barcode: d.barcode || null,
                    description: d.description || null,
                };
                if (id) delete out.stock_quantity;
                return out;
            }}
        />
    );
}

type Adjust = 'in' | 'out' | 'adjustment';

export function AdjustStock({ id }: { id: number }) {
    return (
        <FormScreen<Record<string, unknown>, { product: Product; suppliers: { id: number; name: string }[] }>
            title="Kirim / chiqim"
            load={route('products.adjust-stock', id)}
            method="post"
            url={route('products.process-stock-adjustment', id)}
            initial={(p) => ({ type: 'in' as Adjust, quantity: '', unit_price: str(p.product.purchase_price_uzs ?? p.product.purchase_price), supplier_id: str(p.product.supplier_id), reason: '', notes: '' })}
            fields={(p, d) => [
                { name: 'type', label: 'Amal', type: 'select', options: [['in', 'Kirim (sotib olish)'], ['out', 'Chiqim (hisobdan chiqarish)'], ['adjustment', 'Tuzatish (aniq qoldiq)']] },
                {
                    name: 'quantity',
                    label: d.type === 'adjustment' ? `Yangi qoldiq (${p.product.unit})` : `Miqdor (${p.product.unit})`,
                    type: 'number',
                    required: true,
                    hint: `Hozir: ${formatQty(p.product.stock_quantity, p.product.unit)}`,
                },
                { name: 'unit_price', label: "Birlik kirim narxi (so'm)", type: 'number', show: (x) => x.type === 'in' },
                { name: 'supplier_id', label: "Ta'minotchi", type: 'select', empty: '—', options: p.suppliers.map((s) => [s.id, s.name]), show: (x) => x.type === 'in', hint: "Tanlansa — ta'minotchi qarziga yoziladi" },
                { name: 'reason', label: 'Sabab' },
                { name: 'notes', label: 'Izoh', type: 'textarea' },
            ]}
            payload={(d) => ({
                ...d,
                quantity: num(d.quantity as string),
                unit_price: num(d.unit_price as string),
                unit_price_uzs: num(d.unit_price as string),
                currency: 'UZS',
                supplier_id: d.type === 'in' && d.supplier_id ? d.supplier_id : null,
                reason: d.reason || null,
                notes: d.notes || null,
            })}
        />
    );
}
