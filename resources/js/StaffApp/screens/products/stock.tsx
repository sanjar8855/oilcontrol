import { Check, ClipboardCheck, FolderTree, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDate, formatMoney, formatQty, num } from '@/lib/format';
import type { Category } from '@/types';
import { str } from '../../form';
import { useAction, useAfterSave, useForm, usePage, usePaged, useToast } from '../../lib/hooks';
import { firstError, send } from '../../lib/http';
import { useNav } from '../../lib/nav';
import { confirmAsk, haptic } from '../../lib/telegram';
import { Badge, Button, cx, Empty, Field, Gate, IconButton, Input, LoadMore, Row, Screen, SearchBar, Section, Segmented, Select, Sheet } from '../../ui';
import FormScreen from '../FormScreen';
import { UNITS } from './products';

type Paged<T> = { data: T[]; current_page: number; last_page: number; total: number };

/* ---------- Katalog ---------- */

type GlobalProduct = {
    id: number;
    name: string;
    unit: string;
    sku: string | null;
    recommended_price: string | null;
    currency?: 'UZS' | 'USD' | null;
    volume_liters: string | null;
    brand?: { name: string } | null;
    global_category?: { name: string } | null;
};

export function Catalog() {
    const [search, setSearch] = useState('');
    const [picked, setPicked] = useState<GlobalProduct | null>(null);
    const [copied, setCopied] = useState<number[]>([]);
    const list = usePaged<GlobalProduct, { products: Paged<GlobalProduct>; copiedGlobalProductIds: number[] }>(
        route('products.catalog'),
        search ? { search } : {},
        (p) => p.products,
    );
    useEffect(() => {
        if (list.state.data) setCopied(list.state.data.copiedGlobalProductIds);
    }, [list.state.data]);

    return (
        <Screen title="Katalogdan qo'shish">
            <SearchBar value={search} onChange={setSearch} placeholder="Moy, filtr, antifriz…" />
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty text="Katalogda topilmadi" />
                    ) : (
                        <Section>
                            {list.items.map((g) => {
                                const done = copied.includes(g.id);
                                return (
                                    <Row
                                        key={g.id}
                                        title={g.name}
                                        subtitle={[g.brand?.name, g.global_category?.name].filter(Boolean).join(' · ')}
                                        right={done ? <Check className="size-5 text-emerald-600" /> : g.recommended_price ? formatMoney(g.recommended_price, g.currency === 'USD' ? 'USD' : 'UZS') : undefined}
                                        rightSub={done ? 'qo\'shilgan' : undefined}
                                        onClick={done ? undefined : () => setPicked(g)}
                                    />
                                );
                            })}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
            {picked && <CopySheet product={picked} onClose={() => setPicked(null)} onDone={(id) => (setCopied((c) => [...c, id]), setPicked(null))} />}
        </Screen>
    );
}

function CopySheet({ product, onClose, onDone }: { product: GlobalProduct; onClose: () => void; onDone: (id: number) => void }) {
    const toast = useToast();
    const [busy, setBusy] = useState(false);
    const [d, setD] = useState({ purchase_price: '', selling_price: str(product.recommended_price && product.currency !== 'USD' ? Math.round(num(product.recommended_price)) : ''), stock_quantity: '0', min_stock_level: '0' });
    const set = (k: keyof typeof d, v: string) => setD((x) => ({ ...x, [k]: v }));

    const save = async () => {
        setBusy(true);
        const res = await send('post', route('products.copy-from-catalog'), {
            items: [{ global_product_id: product.id, purchase_price: num(d.purchase_price), selling_price: num(d.selling_price), stock_quantity: num(d.stock_quantity), min_stock_level: num(d.min_stock_level) }],
        });
        setBusy(false);
        if (!res.ok) return toast.show(firstError(res) ?? 'Xatolik', 'error');
        haptic('success');
        toast.show(res.flash?.success ?? "Qo'shildi");
        onDone(product.id);
    };

    return (
        <Sheet open onClose={onClose} title={product.name}>
            <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Kirim narxi">
                        <Input inputMode="decimal" value={d.purchase_price} onChange={(e) => set('purchase_price', e.target.value)} />
                    </Field>
                    <Field label="Sotuv narxi">
                        <Input inputMode="decimal" value={d.selling_price} onChange={(e) => set('selling_price', e.target.value)} />
                    </Field>
                    <Field label={`Qoldiq (${product.unit})`}>
                        <Input inputMode="decimal" value={d.stock_quantity} onChange={(e) => set('stock_quantity', e.target.value)} />
                    </Field>
                    <Field label="Minimal qoldiq">
                        <Input inputMode="decimal" value={d.min_stock_level} onChange={(e) => set('min_stock_level', e.target.value)} />
                    </Field>
                </div>
                <Button onClick={save} loading={busy}>
                    Omborga qo'shish
                </Button>
            </div>
        </Sheet>
    );
}

/* ---------- Ommaviy qo'shish ---------- */

type BulkRow = { name: string; unit: string; purchase_price: string; selling_price: string; stock_quantity: string; category_id: string; supplier_id: string };
const emptyRow = (): BulkRow => ({ name: '', unit: 'dona', purchase_price: '', selling_price: '', stock_quantity: '', category_id: '', supplier_id: '' });

export function BulkCreate() {
    const state = usePage<{ categories: Category[]; suppliers: { id: number; name: string }[] }>(route('products.bulk-create'));
    const form = useForm({ rows: [emptyRow(), emptyRow(), emptyRow()] });
    const after = useAfterSave();
    const rows = form.data.rows;
    const setRow = (i: number, k: keyof BulkRow, v: string) => form.set('rows', rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

    const save = async () => {
        const items = rows
            .filter((r) => r.name.trim())
            .map((r) => ({
                name: r.name.trim(),
                unit: r.unit,
                purchase_price: num(r.purchase_price),
                selling_price: num(r.selling_price),
                stock_quantity: num(r.stock_quantity),
                min_stock_level: 0,
                category_id: r.category_id || null,
                supplier_id: r.supplier_id || null,
            }));
        after(await form.submit('post', route('products.bulk-store'), { items }));
    };

    return (
        <Screen title="Ommaviy qo'shish">
            <Gate state={state}>
                {(p) => (
                    <>
                        {rows.map((r, i) => (
                            <div key={i} className="space-y-2 rounded-2xl bg-white p-3 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-slate-400">#{i + 1}</span>
                                    <Input value={r.name} onChange={(e) => setRow(i, 'name', e.target.value)} placeholder="Nomi" invalid={!!form.errors[`items.${i}.name`]} />
                                    {rows.length > 1 && (
                                        <button type="button" onClick={() => form.set('rows', rows.filter((_, j) => j !== i))} className="p-1 text-slate-400" aria-label="O'chirish">
                                            <Trash2 className="size-4" />
                                        </button>
                                    )}
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    <Input inputMode="decimal" value={r.purchase_price} onChange={(e) => setRow(i, 'purchase_price', e.target.value)} placeholder="Kirim" />
                                    <Input inputMode="decimal" value={r.selling_price} onChange={(e) => setRow(i, 'selling_price', e.target.value)} placeholder="Sotuv" />
                                    <Input inputMode="decimal" value={r.stock_quantity} onChange={(e) => setRow(i, 'stock_quantity', e.target.value)} placeholder="Qoldiq" />
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    <Select value={r.unit} onChange={(e) => setRow(i, 'unit', e.target.value)}>
                                        {UNITS.map(([u]) => (
                                            <option key={u}>{u}</option>
                                        ))}
                                    </Select>
                                    <Select value={r.category_id} onChange={(e) => setRow(i, 'category_id', e.target.value)}>
                                        <option value="">Kategoriya</option>
                                        {p.categories
                                            .filter((c) => !c.type || c.type === 'product')
                                            .map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                    </Select>
                                    <Select value={r.supplier_id} onChange={(e) => setRow(i, 'supplier_id', e.target.value)}>
                                        <option value="">Ta'minotchi</option>
                                        {p.suppliers.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.name}
                                            </option>
                                        ))}
                                    </Select>
                                </div>
                            </div>
                        ))}
                        <Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => form.set('rows', [...rows, emptyRow()])}>
                            Qator qo'shish
                        </Button>
                        <Button onClick={save} loading={form.processing} disabled={!rows.some((r) => r.name.trim())}>
                            Saqlash ({rows.filter((r) => r.name.trim()).length})
                        </Button>
                    </>
                )}
            </Gate>
        </Screen>
    );
}

/* ---------- Inventarizatsiya ---------- */

type InventoryRow = { id: number; status: string; started_at: string; completed_at: string | null; notes: string | null; items_count: number; counted_items_count: number; branch?: { name: string } | null; user?: { name: string } | null };

export function Inventories() {
    const nav = useNav();
    const list = usePaged<InventoryRow, { inventories: Paged<InventoryRow> }>(route('inventories.index'), {}, (p) => p.inventories);
    return (
        <Screen
            title="Inventarizatsiya"
            action={
                <IconButton onClick={() => nav.push('inventoryCreate')} label="Boshlash">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty icon={<ClipboardCheck className="size-6" />} text="Hali inventarizatsiya o'tkazilmagan">
                            <Button onClick={() => nav.push('inventoryCreate')}>Boshlash</Button>
                        </Empty>
                    ) : (
                        <Section>
                            {list.items.map((inv) => (
                                <Row
                                    key={inv.id}
                                    title={`${formatDate(inv.started_at)}${inv.branch ? ` · ${inv.branch.name}` : ''}`}
                                    subtitle={`${inv.counted_items_count}/${inv.items_count} sanaldi${inv.notes ? ` · ${inv.notes}` : ''}`}
                                    rightSub={inv.status === 'completed' ? <Badge tone="emerald">yakunlangan</Badge> : <Badge tone="amber">jarayonda</Badge>}
                                    onClick={() => nav.push('inventoryShow', { id: inv.id })}
                                />
                            ))}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function InventoryCreate() {
    return (
        <FormScreen<Record<string, unknown>, { branches: { id: number; name: string }[] }>
            title="Inventarizatsiya boshlash"
            load={route('inventories.create')}
            method="post"
            url={route('inventories.store')}
            initial={() => ({ branch_id: '', notes: '' })}
            fields={(p) => [
                { name: 'branch_id', label: 'Filial', type: 'select', empty: 'Barcha filiallar', options: p.branches.map((b) => [b.id, b.name]), show: () => p.branches.length > 0 },
                { name: 'notes', label: 'Izoh', type: 'textarea' },
            ]}
            payload={(d) => ({ branch_id: d.branch_id || null, notes: d.notes || null })}
            submitLabel="Boshlash"
        />
    );
}

type InvItem = { id: number; system_quantity: string; counted_quantity: string | null; notes: string | null; product: { id: number; name: string; unit: string; purchase_price?: string | null } };

export function InventoryShow({ id }: { id: number }) {
    const state = usePage<{ inventory: InventoryRow & { items: InvItem[] } }>(route('inventories.show', id));
    const action = useAction();
    const toast = useToast();
    const [counts, setCounts] = useState<Record<number, string>>({});
    const [filter, setFilter] = useState<'all' | 'pending' | 'diff'>('all');
    const [query, setQuery] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (state.data) setCounts(Object.fromEntries(state.data.inventory.items.map((i) => [i.id, i.counted_quantity === null ? '' : String(num(i.counted_quantity))])));
    }, [state.data]);

    const save = async () => {
        const items = state.data!.inventory.items.map((i) => ({ id: i.id, counted_quantity: counts[i.id] === '' || counts[i.id] === undefined ? null : num(counts[i.id]), notes: i.notes }));
        setBusy(true);
        const res = await send('put', route('inventories.update', id), { items });
        setBusy(false);
        if (!res.ok) {
            toast.show(firstError(res) ?? 'Xatolik', 'error');
            return false;
        }
        return true;
    };

    const complete = async () => {
        if (!(await confirmAsk("Yakunlaysizmi? Ombor qoldiqlari sanalgan miqdorga o'rnatiladi."))) return;
        if (await save()) await action('post', route('inventories.complete', id), undefined, 'stay').then(() => state.reload());
    };

    const remove = async () => {
        if (await confirmAsk("Inventarizatsiyani o'chirmoqchimisiz?")) await action('delete', route('inventories.destroy', id));
    };

    return (
        <Screen
            title="Inventarizatsiya"
            action={
                <IconButton onClick={remove} label="O'chirish">
                    <Trash2 className="size-5 text-red-500" />
                </IconButton>
            }
        >
            <Gate state={state}>
                {({ inventory: inv }) => {
                    const done = inv.status === 'completed';
                    const term = query.trim().toLowerCase();
                    const rows = inv.items.filter((i) => {
                        const c = counts[i.id] ?? '';
                        if (term && !i.product.name.toLowerCase().includes(term)) return false;
                        if (filter === 'pending') return c === '';
                        if (filter === 'diff') return c !== '' && Math.abs(num(c) - num(i.system_quantity)) > 0.001;
                        return true;
                    });
                    const counted = inv.items.filter((i) => (counts[i.id] ?? '') !== '').length;
                    return (
                        <>
                            <p className="text-sm text-slate-500">
                                {formatDate(inv.started_at)} · {counted}/{inv.items.length} sanaldi {done && <Badge tone="emerald">yakunlangan</Badge>}
                            </p>
                            <SearchBar value={query} onChange={setQuery} delay={0} />
                            <Segmented
                                value={filter}
                                onChange={setFilter}
                                options={[
                                    ['all', 'Hammasi'],
                                    ['pending', 'Sanalmagan'],
                                    ['diff', 'Farqli'],
                                ]}
                            />
                            <Section>
                                {rows.map((i) => {
                                    const c = counts[i.id] ?? '';
                                    const diff = c === '' ? null : num(c) - num(i.system_quantity);
                                    return (
                                        <div key={i.id} className="flex items-center gap-3 px-4 py-2.5">
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-[15px] font-medium">{i.product.name}</p>
                                                <p className="text-xs text-slate-500">
                                                    Tizimda: {formatQty(i.system_quantity, i.product.unit)}
                                                    {diff !== null && Math.abs(diff) > 0.001 && <span className={cx('ml-1 font-semibold', diff > 0 ? 'text-emerald-600' : 'text-red-600')}>({diff > 0 ? '+' : ''}{formatQty(diff)})</span>}
                                                </p>
                                            </div>
                                            <Input
                                                disabled={done}
                                                inputMode="decimal"
                                                className="w-24 py-2 text-right"
                                                value={c}
                                                onChange={(e) => setCounts((x) => ({ ...x, [i.id]: e.target.value }))}
                                                placeholder="Sanoq"
                                            />
                                        </div>
                                    );
                                })}
                            </Section>
                            {!done && (
                                <>
                                    <Button variant="secondary" loading={busy} onClick={async () => (await save()) && toast.show('Saqlandi')}>
                                        Saqlash
                                    </Button>
                                    <Button onClick={complete} disabled={counted === 0}>
                                        Yakunlash
                                    </Button>
                                </>
                            )}
                        </>
                    );
                }}
            </Gate>
        </Screen>
    );
}

/* ---------- Kategoriyalar ---------- */

export function Categories() {
    const nav = useNav();
    const list = usePaged<Category, { categories: Paged<Category> }>(route('categories.index'), {}, (p) => p.categories);
    return (
        <Screen
            title="Kategoriyalar"
            action={
                <IconButton onClick={() => nav.push('categoryForm')} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty icon={<FolderTree className="size-6" />} text="Kategoriya yo'q" />
                    ) : (
                        <Section>
                            {list.items.map((c) => (
                                <Row
                                    key={c.id}
                                    title={c.name}
                                    subtitle={c.type === 'expense' ? 'Xarajat' : 'Mahsulot'}
                                    rightSub={c.is_active ? `${c.products_count ?? 0} ta` : <Badge>nofaol</Badge>}
                                    onClick={() => nav.push('categoryForm', { id: c.id })}
                                />
                            ))}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function CategoryForm({ id }: { id?: number }) {
    return (
        <FormScreen<Record<string, unknown>, { category?: Category }>
            title={id ? 'Kategoriya' : 'Yangi kategoriya'}
            load={id ? route('categories.edit', id) : null}
            method={id ? 'put' : 'post'}
            url={id ? route('categories.update', id) : route('categories.store')}
            deleteUrl={id ? route('categories.destroy', id) : undefined}
            initial={(p) => ({ name: str(p.category?.name), type: p.category?.type ?? 'product', description: str(p.category?.description), is_active: p.category?.is_active ?? true })}
            fields={() => [
                { name: 'name', label: 'Nomi', required: true },
                { name: 'type', label: 'Turi', type: 'select', options: [['product', 'Mahsulot'], ['expense', 'Xarajat']] },
                { name: 'description', label: 'Tavsif', type: 'textarea' },
                { name: 'is_active', label: 'Faol', type: 'toggle' },
            ]}
            payload={(d) => ({ ...d, description: d.description || null })}
        />
    );
}
