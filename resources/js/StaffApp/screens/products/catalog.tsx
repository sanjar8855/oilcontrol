import { BookOpen, Check, FolderTree, Tag, X } from 'lucide-react';
import { useState } from 'react';
import { formatMoney, num } from '@/lib/format';
import { useAfterSave, usePage, usePaged, useToast } from '../../lib/hooks';
import { firstError, send } from '../../lib/http';
import { useNav } from '../../lib/nav';
import { confirmAsk, haptic } from '../../lib/telegram';
import { Button, CheckRow, cx, Empty, Gate, Input, LoadMore, Row, Screen, SearchBar, Section } from '../../ui';

/*
 * Katalogdan qo'shish (kompaniya): brend → kategoriya → mahsulotlarni belgilash →
 * tanlanganlarga narx/qoldiqni birdaniga kiritish. Server: products.catalog va
 * products.copy-from-catalog (saytdagi bilan bir xil).
 */

type Paged<T> = { data: T[]; current_page: number; last_page: number; total: number };
type Counted = { id: number; name: string; products_count: number };

export type CatalogItem = {
    id: number;
    name: string;
    unit: string;
    sku: string | null;
    recommended_price: string | null;
    currency?: 'UZS' | 'USD' | null;
    brand?: { name: string } | null;
    global_category?: { name: string } | null;
};

type CatalogProps = {
    products: Paged<CatalogItem>;
    brands: Counted[];
    categories: Counted[];
    copiedGlobalProductIds: number[];
    brandCategories: Counted[] | null;
    brandUncategorizedCount: number | null;
    unbrandedCount: number;
};

type Filter = { brand_id?: number | 'none'; category_id?: number | 'none' };

const count = (n: number) => <span className="text-sm font-semibold text-slate-500">{n}</span>;

/* ---------- 1. Brendlar (va qidiruv) ---------- */

export function Catalog() {
    const nav = useNav();
    const [search, setSearch] = useState('');
    const state = usePage<CatalogProps>(route('products.catalog'));

    return (
        <Screen title="Katalogdan qo'shish">
            <SearchBar value={search} onChange={setSearch} placeholder="Moy, filtr, antifriz…" />
            {search ? (
                <PickList filter={{}} search={search} />
            ) : (
                <Gate state={state}>
                    {(p) => {
                        const brands = p.brands.filter((b) => b.products_count > 0);
                        const categories = p.categories.filter((c) => c.products_count > 0);
                        if (brands.length === 0 && categories.length === 0 && p.unbrandedCount === 0) return <Empty icon={<BookOpen className="size-6" />} text="Katalog hozircha bo'sh" />;
                        return (
                            <>
                                {(brands.length > 0 || p.unbrandedCount > 0) && (
                                    <Section title="Brend bo'yicha">
                                        {brands.map((b) => (
                                            <Row key={b.id} icon={<Tag className="size-4" />} title={b.name} right={count(b.products_count)} onClick={() => nav.push('catalogBrand', { brand_id: b.id, title: b.name })} />
                                        ))}
                                        {p.unbrandedCount > 0 && (
                                            <Row icon={<Tag className="size-4" />} title="Brendsiz" right={count(p.unbrandedCount)} onClick={() => nav.push('catalogBrand', { brand_id: 'none', title: 'Brendsiz' })} />
                                        )}
                                    </Section>
                                )}
                                {categories.length > 0 && (
                                    <Section title="Kategoriya bo'yicha">
                                        {categories.map((c) => (
                                            <Row key={c.id} icon={<FolderTree className="size-4" />} title={c.name} right={count(c.products_count)} onClick={() => nav.push('catalogPick', { category_id: c.id, title: c.name })} />
                                        ))}
                                    </Section>
                                )}
                            </>
                        );
                    }}
                </Gate>
            )}
        </Screen>
    );
}

/* ---------- 2. Brend ichidagi kategoriyalar ---------- */

export function CatalogBrand({ brand_id, title }: { brand_id: number | 'none'; title: string }) {
    const nav = useNav();
    const state = usePage<CatalogProps>(route('products.catalog'), { brand_id });

    return (
        <Screen title={title} subtitle="Kategoriyani tanlang">
            <Gate state={state}>
                {(p) => (
                    <Section>
                        <Row icon={<BookOpen className="size-4" />} title="Hammasi" right={count(p.products.total)} onClick={() => nav.push('catalogPick', { brand_id, title })} />
                        {(p.brandCategories ?? []).map((c) => (
                            <Row key={c.id} icon={<FolderTree className="size-4" />} title={c.name} right={count(c.products_count)} onClick={() => nav.push('catalogPick', { brand_id, category_id: c.id, title: `${title} · ${c.name}` })} />
                        ))}
                        {(p.brandUncategorizedCount ?? 0) > 0 && (
                            <Row
                                icon={<FolderTree className="size-4" />}
                                title="Kategoriyasiz"
                                right={count(p.brandUncategorizedCount ?? 0)}
                                onClick={() => nav.push('catalogPick', { brand_id, category_id: 'none', title: `${title} · Kategoriyasiz` })}
                            />
                        )}
                    </Section>
                )}
            </Gate>
        </Screen>
    );
}

/* ---------- 3. Mahsulotlarni belgilash ---------- */

export function CatalogPick({ brand_id, category_id, title }: Filter & { title: string }) {
    const [search, setSearch] = useState('');
    return (
        <Screen title={title} subtitle="Qo'shmoqchi bo'lganlaringizni belgilang">
            <SearchBar value={search} onChange={setSearch} placeholder="Shu bo'limdan qidirish…" />
            <PickList filter={{ brand_id, category_id }} search={search} />
        </Screen>
    );
}

function PickList({ filter, search }: { filter: Filter; search: string }) {
    const nav = useNav();
    const [picked, setPicked] = useState<Map<number, CatalogItem>>(new Map());
    const params: Record<string, unknown> = {};
    if (filter.brand_id !== undefined) params.brand_id = filter.brand_id;
    if (filter.category_id !== undefined) params.category_id = filter.category_id;
    if (search) params.search = search;
    const list = usePaged<CatalogItem, CatalogProps>(route('products.catalog'), params, (p) => p.products);
    const copied = new Set(list.state.data?.copiedGlobalProductIds ?? []);

    const selectable = list.items.filter((g) => !copied.has(g.id));
    const allPicked = selectable.length > 0 && selectable.every((g) => picked.has(g.id));
    const toggle = (g: CatalogItem) =>
        setPicked((m) => {
            const n = new Map(m);
            if (n.has(g.id)) n.delete(g.id);
            else n.set(g.id, g);
            return n;
        });
    const toggleAll = () =>
        setPicked((m) => {
            const n = new Map(m);
            selectable.forEach((g) => (allPicked ? n.delete(g.id) : n.set(g.id, g)));
            return n;
        });

    return (
        <>
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty text="Katalogda topilmadi" />
                    ) : (
                        <Section
                            title={`${list.state.data?.products.total ?? list.items.length} ta mahsulot`}
                            action={
                                selectable.length > 0 && (
                                    <button type="button" onClick={toggleAll} className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                                        {allPicked ? 'Belgini olish' : 'Hammasini belgilash'}
                                    </button>
                                )
                            }
                        >
                            {list.items.map((g) => {
                                const done = copied.has(g.id);
                                return (
                                    <CheckRow
                                        key={g.id}
                                        title={g.name}
                                        subtitle={done ? "Omborda bor" : [g.brand?.name, g.global_category?.name, g.unit].filter(Boolean).join(' · ')}
                                        right={!done && g.recommended_price ? formatMoney(g.recommended_price, g.currency === 'USD' ? 'USD' : 'UZS') : undefined}
                                        checked={picked.has(g.id)}
                                        disabled={done}
                                        onToggle={() => toggle(g)}
                                    />
                                );
                            })}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
            {picked.size > 0 && (
                <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-10">
                    <Button icon={<Check className="size-5" />} onClick={() => nav.push('catalogCopy', { items: [...picked.values()] })} className="shadow-lg">
                        Tanlanganlarni qo'shish ({picked.size})
                    </Button>
                </div>
            )}
        </>
    );
}

/* ---------- 4. Narx va qoldiqni ommaviy kiritish ---------- */

type Line = { purchase_price: string; selling_price: string; stock_quantity: string };
const FIELDS: [keyof Line, string][] = [
    ['purchase_price', 'Kirim'],
    ['selling_price', 'Sotuv'],
    ['stock_quantity', 'Qoldiq'],
];

const recommended = (g: CatalogItem) => (g.recommended_price && g.currency !== 'USD' ? String(Math.round(num(g.recommended_price))) : '');

export function CatalogCopy({ items: initial }: { items: CatalogItem[] }) {
    const nav = useNav();
    const toast = useToast();
    const after = useAfterSave();
    const [items, setItems] = useState(initial);
    const [lines, setLines] = useState<Record<number, Line>>(() =>
        Object.fromEntries(initial.map((g) => [g.id, { purchase_price: '', selling_price: recommended(g), stock_quantity: '' }])),
    );
    const [common, setCommon] = useState<Line & { min_stock_level: string }>({ purchase_price: '', selling_price: '', stock_quantity: '', min_stock_level: '' });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);

    const setLine = (id: number, k: keyof Line, v: string) => setLines((l) => ({ ...l, [id]: { ...l[id], [k]: v } }));
    const applyCommon = () => {
        setLines((l) =>
            Object.fromEntries(
                Object.entries(l).map(([id, line]) => [
                    id,
                    {
                        purchase_price: common.purchase_price || line.purchase_price,
                        selling_price: common.selling_price || line.selling_price,
                        stock_quantity: common.stock_quantity || line.stock_quantity,
                    },
                ]),
            ),
        );
        haptic('success');
        toast.show(`${items.length} ta mahsulotga qo'llandi`);
    };

    const save = async () => {
        const noPrice = items.filter((g) => !num(lines[g.id].selling_price)).length;
        if (noPrice > 0 && !(await confirmAsk(`${noPrice} ta mahsulotda sotuv narxi kiritilmagan (0 bo'ladi). Davom etasizmi?`))) return;
        setBusy(true);
        const res = await send('post', route('products.copy-from-catalog'), {
            items: items.map((g) => ({
                global_product_id: g.id,
                purchase_price: num(lines[g.id].purchase_price),
                selling_price: num(lines[g.id].selling_price),
                stock_quantity: num(lines[g.id].stock_quantity),
                min_stock_level: num(common.min_stock_level),
            })),
        });
        setBusy(false);
        if (!res.ok) {
            haptic('error');
            setErrors(res.errors);
            return toast.show(firstError(res) ?? 'Xatolik', 'error');
        }
        after(res);
    };

    return (
        <Screen
            title={`${items.length} ta mahsulot`}
            subtitle="Narx va qoldiqni kiriting"
            footer={
                <Button onClick={save} loading={busy}>
                    Omborga qo'shish ({items.length})
                </Button>
            }
        >
            <div className="space-y-3 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-900">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Hammasiga bir xil</p>
                <div className="grid grid-cols-2 gap-2">
                    <Input inputMode="decimal" value={common.purchase_price} onChange={(e) => setCommon((c) => ({ ...c, purchase_price: e.target.value }))} placeholder="Kirim narxi" />
                    <Input inputMode="decimal" value={common.selling_price} onChange={(e) => setCommon((c) => ({ ...c, selling_price: e.target.value }))} placeholder="Sotuv narxi" />
                    <Input inputMode="decimal" value={common.stock_quantity} onChange={(e) => setCommon((c) => ({ ...c, stock_quantity: e.target.value }))} placeholder="Qoldiq" />
                    <Input inputMode="decimal" value={common.min_stock_level} onChange={(e) => setCommon((c) => ({ ...c, min_stock_level: e.target.value }))} placeholder="Minimal qoldiq" />
                </div>
                <Button variant="secondary" onClick={applyCommon} disabled={!common.purchase_price && !common.selling_price && !common.stock_quantity}>
                    Hammasiga qo'llash
                </Button>
                <p className="text-xs text-amber-800/80 dark:text-amber-300/80">Bo'sh qoldirilgan maydon o'zgarmaydi. Keyin pastda har birini alohida tuzatishingiz mumkin. Minimal qoldiq hammasiga saqlashda yoziladi.</p>
            </div>

            <div className="space-y-2">
                {items.map((g, i) => (
                    <div key={g.id} className="space-y-2 rounded-2xl bg-white p-3 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
                        <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1">
                                <p className="text-[15px] leading-snug font-medium">{g.name}</p>
                                <p className="text-xs text-slate-500">{[g.brand?.name, g.unit].filter(Boolean).join(' · ')}</p>
                            </div>
                            <button type="button" onClick={() => (items.length === 1 ? nav.pop() : setItems((x) => x.filter((y) => y.id !== g.id)))} className="p-1 text-slate-400" aria-label="Olib tashlash">
                                <X className="size-4" />
                            </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            {FIELDS.map(([k, label]) => (
                                <label key={k} className="block">
                                    <span className="mb-0.5 block text-[11px] text-slate-500">{k === 'stock_quantity' ? `${label} (${g.unit})` : label}</span>
                                    <Input
                                        inputMode="decimal"
                                        value={lines[g.id][k]}
                                        onChange={(e) => setLine(g.id, k, e.target.value)}
                                        invalid={!!errors[`items.${i}.${k}`]}
                                        className={cx('px-2.5 py-2 text-sm')}
                                    />
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </Screen>
    );
}
