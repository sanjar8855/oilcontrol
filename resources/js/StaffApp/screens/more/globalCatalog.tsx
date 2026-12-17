import { AlertTriangle, BookOpen, Car, Factory, FolderInput, FolderTree, MoreHorizontal, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { usePage, usePaged, useToast } from '../../lib/hooks';
import { firstError, send } from '../../lib/http';
import { useNav } from '../../lib/nav';
import { confirmAsk, haptic } from '../../lib/telegram';
import { Badge, Button, CheckRow, Empty, Field, Gate, IconButton, Input, LoadMore, Row, Screen, SearchBar, Section, Segmented, Select, Sheet } from '../../ui';

/*
 * Superadmin: global katalog (barcha ustaxonalar uchun umumiy) — kategoriya/brendlarni
 * boshqarish va mahsulotlarni ommaviy kategoriya/brendga o'tkazish.
 * Server: global-categories.*, brands.*, global-products.* (saytdagi bilan bir xil).
 */

type Paged<T> = { data: T[]; current_page: number; last_page: number; total: number };
type Named = { id: number; name: string };
type Kind = 'category' | 'brand';

type CatalogIndex = {
    categories: (Named & { global_products_count: number; is_active: boolean })[];
    brands: (Named & { products_count: number; is_active: boolean })[];
    emptyCategories: (Named & { is_active: boolean })[];
    emptyBrands: (Named & { is_active: boolean })[];
};
type Taxon = Named & { is_active?: boolean; count: number };

type ProductsIndex = {
    products: Paged<{ id: number; name: string; sku: string | null; unit: string; is_active: boolean; global_category?: Named | null; brand?: Named | null }>;
    uncategorizedCount: number;
    unbrandedCount: number;
    categoryOptions: Named[];
    brandOptions: Named[];
};

const count = (n: number) => <span className="text-sm font-semibold text-slate-500">{n}</span>;

/* ---------- Hub: mahsulotlar, brendlar, kategoriyalar ---------- */

type CarMakesSummary = { carMakes: { id: number; name: string; car_models_count: number; car_models: { id: number; name: string }[] }[] };

/** Har bir so'z matnda bo'lishi kerak: "chev cap" → Chevrolet Captiva. */
const matcher = (query: string) => {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    return { empty: tokens.length === 0, hit: (text: string) => tokens.every((t) => text.toLowerCase().includes(t)) };
};

const LIMIT = 8;

export function GlobalCatalog() {
    const nav = useNav();
    const [query, setQuery] = useState('');
    const state = usePage<CatalogIndex>(route('global-categories.index'));
    const stats = usePage<ProductsIndex>(route('global-products.index'));
    const cars = usePage<CarMakesSummary>(route('car-makes.index'), { summary: 1 });
    const brandsTotal = state.data ? state.data.brands.length + state.data.emptyBrands.length : undefined;
    const catsTotal = state.data ? state.data.categories.length + state.data.emptyCategories.length : undefined;

    return (
        <Screen title="Global katalog" subtitle="Barcha ustaxonalar uchun umumiy">
            <SearchBar value={query} onChange={setQuery} placeholder="Brend, kategoriya, mahsulot, mashina…" />
            {query.trim() ? (
                <CatalogSearch query={query.trim()} catalog={state.data} cars={cars.data} />
            ) : (
                <>
                    <Section title="Global mahsulotlar">
                        <Row icon={<BookOpen className="size-4" />} title="Barcha mahsulotlar" right={stats.data ? count(stats.data.products.total) : undefined} onClick={() => nav.push('globalProducts', { title: 'Barcha mahsulotlar' })} />
                        {(stats.data?.uncategorizedCount ?? 0) > 0 && (
                            <Row
                                icon={<AlertTriangle className="size-4 text-amber-500" />}
                                title="Kategoriyasiz"
                                subtitle="Belgilab, kategoriyaga o'tkazing"
                                right={count(stats.data!.uncategorizedCount)}
                                onClick={() => nav.push('globalProducts', { category_id: 'none', title: 'Kategoriyasiz' })}
                            />
                        )}
                        {(stats.data?.unbrandedCount ?? 0) > 0 && (
                            <Row
                                icon={<AlertTriangle className="size-4 text-amber-500" />}
                                title="Brendsiz"
                                right={count(stats.data!.unbrandedCount)}
                                onClick={() => nav.push('globalProducts', { brand_id: 'none', title: 'Brendsiz' })}
                            />
                        )}
                    </Section>
                    <Section>
                        <Row icon={<Tag className="size-4" />} title="Global brendlar" right={brandsTotal !== undefined ? count(brandsTotal) : undefined} onClick={() => nav.push('globalTaxa', { kind: 'brand' })} />
                        <Row icon={<FolderTree className="size-4" />} title="Global kategoriyalar" right={catsTotal !== undefined ? count(catsTotal) : undefined} onClick={() => nav.push('globalTaxa', { kind: 'category' })} />
                        <Row icon={<Factory className="size-4" />} title="Mashina markalari" subtitle="Modellar, moy/antifriz hajmi, mos mahsulotlar" right={cars.data ? count(cars.data.carMakes.length) : undefined} onClick={() => nav.push('carMakes')} />
                    </Section>
                </>
            )}
        </Screen>
    );
}

/** Hub qidiruvi: natijalar 4 bo'limda — brendlar, kategoriyalar, mahsulotlar, mashinalar. */
function CatalogSearch({ query, catalog, cars }: { query: string; catalog: CatalogIndex | null; cars: CarMakesSummary | null }) {
    const nav = useNav();
    const { hit } = matcher(query);
    const products = usePage<ProductsIndex>(route('global-products.index'), { search: query });

    const brands: Taxon[] = catalog
        ? [...catalog.brands.map((b) => ({ ...b, count: b.products_count })), ...catalog.emptyBrands.map((b) => ({ ...b, count: 0 }))].filter((t) => hit(t.name))
        : [];
    const categories: Taxon[] = catalog
        ? [...catalog.categories.map((c) => ({ ...c, count: c.global_products_count })), ...catalog.emptyCategories.map((c) => ({ ...c, count: 0 }))].filter((t) => hit(t.name))
        : [];
    const makes = cars ? cars.carMakes.filter((m) => hit(m.name)) : [];
    const models = cars ? cars.carMakes.flatMap((m) => m.car_models.filter((cm) => hit(`${m.name} ${cm.name}`)).map((cm) => ({ ...cm, make: m }))) : [];
    const productList = products.data?.products;

    const nothing = catalog && cars && productList && brands.length + categories.length + makes.length + models.length + productList.total === 0;
    if (nothing) return <Empty text="Hech narsa topilmadi" />;

    const more = (n: number, onClick: () => void) =>
        n > LIMIT && <Row title={<span className="font-semibold text-amber-600">Yana {n - LIMIT} ta…</span>} onClick={onClick} />;

    return (
        <>
            <Section title={`Brendlar (${brands.length})`}>
                {brands.length === 0 && <Row title={<span className="text-slate-500">Topilmadi</span>} />}
                {brands.slice(0, LIMIT).map((t) => (
                    <Row key={t.id} icon={<Tag className="size-4" />} title={t.name} right={count(t.count)} onClick={() => nav.push('globalTaxon', { kind: 'brand', item: t })} />
                ))}
                {more(brands.length, () => nav.push('globalTaxa', { kind: 'brand' }))}
            </Section>
            <Section title={`Kategoriyalar (${categories.length})`}>
                {categories.length === 0 && <Row title={<span className="text-slate-500">Topilmadi</span>} />}
                {categories.slice(0, LIMIT).map((t) => (
                    <Row key={t.id} icon={<FolderTree className="size-4" />} title={t.name} right={count(t.count)} onClick={() => nav.push('globalTaxon', { kind: 'category', item: t })} />
                ))}
                {more(categories.length, () => nav.push('globalTaxa', { kind: 'category' }))}
            </Section>
            <Section title={`Mahsulotlar${productList ? ` (${productList.total})` : ''}`}>
                {!productList ? (
                    <Row title={<span className="text-slate-500">Qidirilmoqda…</span>} />
                ) : productList.total === 0 ? (
                    <Row title={<span className="text-slate-500">Topilmadi</span>} />
                ) : (
                    <>
                        {productList.data.slice(0, LIMIT).map((g) => (
                            <Row
                                key={g.id}
                                icon={<BookOpen className="size-4" />}
                                title={
                                    <>
                                        {g.name} {!g.is_active && <Badge tone="red">nofaol</Badge>}
                                    </>
                                }
                                subtitle={[g.global_category?.name ?? 'Kategoriyasiz', g.brand?.name ?? 'Brendsiz'].join(' · ')}
                                onClick={() => nav.push('globalProducts', { title: g.name, initialSearch: g.name })}
                            />
                        ))}
                        {more(productList.total, () => nav.push('globalProducts', { title: `«${query}»`, initialSearch: query }))}
                    </>
                )}
            </Section>
            <Section title={`Mashinalar (${makes.length + models.length})`}>
                {makes.length + models.length === 0 && <Row title={<span className="text-slate-500">Topilmadi</span>} />}
                {makes.slice(0, LIMIT).map((m) => (
                    <Row key={`mk${m.id}`} icon={<Factory className="size-4" />} title={m.name} right={m.car_models_count} rightSub="model" onClick={() => nav.push('carMakeModels', { make_id: m.id, title: m.name })} />
                ))}
                {models.slice(0, Math.max(0, LIMIT * 2 - Math.min(makes.length, LIMIT))).map((cm) => (
                    <Row key={`md${cm.id}`} icon={<Car className="size-4" />} title={cm.name} subtitle={cm.make.name} onClick={() => nav.push('carModelShow', { make_id: cm.make.id, model_id: cm.id })} />
                ))}
            </Section>
        </>
    );
}

/* ---------- Brendlar yoki kategoriyalar ro'yxati ---------- */

const LABEL: Record<Kind, { one: string; many: string; icon: typeof Tag }> = {
    brand: { one: 'Brend', many: 'Global brendlar', icon: Tag },
    category: { one: 'Kategoriya', many: 'Global kategoriyalar', icon: FolderTree },
};

export function GlobalTaxa({ kind }: { kind: Kind }) {
    const nav = useNav();
    const state = usePage<CatalogIndex>(route('global-categories.index'));
    const [adding, setAdding] = useState(false);
    const [search, setSearch] = useState('');
    const L = LABEL[kind];
    const Icon = L.icon;

    const items = (p: CatalogIndex): Taxon[] => {
        const all: Taxon[] =
            kind === 'brand'
                ? [...p.brands.map((b) => ({ ...b, count: b.products_count })), ...p.emptyBrands.map((b) => ({ ...b, count: 0 }))]
                : [...p.categories.map((c) => ({ ...c, count: c.global_products_count })), ...p.emptyCategories.map((c) => ({ ...c, count: 0 }))];
        const q = search.trim().toLowerCase();
        return q ? all.filter((t) => t.name.toLowerCase().includes(q)) : all;
    };

    return (
        <Screen
            title={L.many}
            subtitle="Global katalog"
            action={
                <IconButton onClick={() => setAdding(true)} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <SearchBar value={search} onChange={setSearch} placeholder="Qidirish…" />
            <Gate state={state}>
                {(p) => {
                    const list = items(p);
                    return list.length === 0 ? (
                        <Empty text={search ? 'Topilmadi' : `${L.one} yo'q`} />
                    ) : (
                        <Section title={`${list.length} ta`}>
                            {list.map((t) => (
                                <Row
                                    key={t.id}
                                    icon={<Icon className="size-4" />}
                                    title={
                                        <>
                                            {t.name} {t.is_active === false && <Badge tone="red">nofaol</Badge>}
                                        </>
                                    }
                                    subtitle={t.count === 0 ? "Mahsulot yo'q" : undefined}
                                    right={count(t.count)}
                                    onClick={() => nav.push('globalTaxon', { kind, item: t })}
                                />
                            ))}
                        </Section>
                    );
                }}
            </Gate>
            {adding && <TaxonSheet kind={kind} onClose={() => setAdding(false)} onSaved={() => (setAdding(false), state.reload())} />}
        </Screen>
    );
}

/* ---------- Brend / kategoriya batafsil: mahsulotlari + tahrirlash/o'chirish ---------- */

export function GlobalTaxon({ kind, item }: { kind: Kind; item: Taxon }) {
    const nav = useNav();
    const toast = useToast();
    const [current, setCurrent] = useState(item);
    const [menu, setMenu] = useState(false);
    const [editing, setEditing] = useState(false);
    const [adding, setAdding] = useState(false);
    const [refresh, setRefresh] = useState(0);
    const L = LABEL[kind];

    const remove = async () => {
        setMenu(false);
        if (current.count > 0) {
            haptic('error');
            return toast.show(`Avval ${current.count} ta mahsulotni belgilab, boshqa ${L.one.toLowerCase()}ga o'tkazing`, 'error');
        }
        if (!(await confirmAsk(`«${current.name}» ${L.one.toLowerCase()}ini o'chirasizmi?`))) return;
        const res = await send('delete', kind === 'brand' ? route('brands.destroy', current.id) : route('global-categories.destroy', current.id));
        if (!res.ok) {
            haptic('error');
            return toast.show(firstError(res) ?? 'Xatolik', 'error');
        }
        haptic('success');
        toast.show(res.flash?.success ?? "O'chirildi");
        nav.pop();
    };

    return (
        <GlobalProducts
            title={current.name}
            subtitle={`${L.one}${current.is_active === false ? ' · nofaol' : ''}`}
            {...(kind === 'brand' ? { brand_id: current.id } : { category_id: current.id })}
            onCount={(n) => setCurrent((c) => (c.count === n ? c : { ...c, count: n }))}
            refresh={refresh}
            action={
                <>
                    <IconButton onClick={() => setAdding(true)} label="Mahsulot qo'shish">
                        <Plus className="size-5" />
                    </IconButton>
                    <IconButton onClick={() => setMenu(true)} label="Amallar">
                        <MoreHorizontal className="size-5" />
                    </IconButton>
                </>
            }
        >
            <Sheet open={menu} onClose={() => setMenu(false)} title={current.name}>
                <Section>
                    <Row icon={<Plus className="size-4" />} title="Mahsulot qo'shish" onClick={() => (setMenu(false), setAdding(true))} />
                    <Row icon={<Pencil className="size-4" />} title="Tahrirlash" onClick={() => (setMenu(false), setEditing(true))} />
                    <Row icon={<Trash2 className="size-4 text-red-500" />} title={<span className="text-red-600">O'chirish</span>} onClick={remove} />
                </Section>
            </Sheet>
            {adding && (
                <NewGlobalProductSheet
                    kind={kind}
                    taxon={current}
                    onClose={() => setAdding(false)}
                    onSaved={() => {
                        setAdding(false);
                        setRefresh((n) => n + 1);
                    }}
                />
            )}
            {editing && (
                <TaxonSheet
                    kind={kind}
                    item={current}
                    onClose={() => setEditing(false)}
                    onSaved={(v) => {
                        setEditing(false);
                        setCurrent((c) => ({ ...c, ...v }));
                    }}
                />
            )}
        </GlobalProducts>
    );
}

/** Brend / kategoriya ichiga yangi global mahsulot (o'sha brend/kategoriya oldindan tanlangan). */
function NewGlobalProductSheet({ kind, taxon, onClose, onSaved }: { kind: Kind; taxon: Taxon; onClose: () => void; onSaved: () => void }) {
    const toast = useToast();
    const [data, setData] = useState({ name: '', sku: '', barcode: '', unit: 'litr', description: '' });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const set = (k: keyof typeof data) => (e: { target: { value: string } }) => setData((d) => ({ ...d, [k]: e.target.value }));

    const save = async () => {
        setBusy(true);
        const res = await send('post', route('global-products.store'), {
            ...data,
            sku: data.sku.trim() || null,
            barcode: data.barcode.trim() || null,
            description: data.description.trim() || null,
            is_active: true,
            ...(kind === 'brand' ? { brand_id: taxon.id } : { category_name: taxon.name }),
        });
        setBusy(false);
        if (!res.ok) {
            haptic('error');
            setErrors(res.errors);
            return toast.show(firstError(res) ?? 'Xatolik', 'error');
        }
        haptic('success');
        toast.show(res.flash?.success ?? "Mahsulot qo'shildi");
        onSaved();
    };

    return (
        <Sheet open onClose={onClose} title={`${taxon.name} — mahsulot qo'shish`}>
            <div className="space-y-3">
                <Field label="Nomi" error={errors.name} required>
                    <Input value={data.name} onChange={set('name')} autoFocus />
                </Field>
                <Field label="O'lchov birligi" error={errors.unit} required>
                    <Select value={data.unit} onChange={set('unit')}>
                        {['dona', 'litr', 'kg', 'metr', 'komplekt'].map((u) => (
                            <option key={u}>{u}</option>
                        ))}
                    </Select>
                </Field>
                <Field label="Artikul (SKU)" error={errors.sku}>
                    <Input value={data.sku} onChange={set('sku')} />
                </Field>
                <Field label="Shtrix-kod" error={errors.barcode}>
                    <Input value={data.barcode} onChange={set('barcode')} inputMode="numeric" />
                </Field>
                <Button onClick={save} loading={busy} disabled={!data.name.trim()}>
                    Saqlash
                </Button>
            </div>
        </Sheet>
    );
}

function TaxonSheet({ kind, item, onClose, onSaved }: { kind: Kind; item?: Taxon; onClose: () => void; onSaved: (v: { name: string }) => void }) {
    const toast = useToast();
    const [name, setName] = useState(item?.name ?? '');
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);
    const label = LABEL[kind].one;

    const save = async () => {
        setBusy(true);
        const url =
            kind === 'brand' ? (item ? route('brands.update', item.id) : route('brands.store')) : item ? route('global-categories.update', item.id) : route('global-categories.store');
        const res = await send(item ? 'put' : 'post', url, { name });
        setBusy(false);
        if (!res.ok) {
            haptic('error');
            setError(res.errors.name ?? firstError(res) ?? 'Xatolik');
            return;
        }
        haptic('success');
        toast.show(res.flash?.success ?? 'Saqlandi');
        onSaved({ name: name.trim() });
    };

    return (
        <Sheet open onClose={onClose} title={item ? `${label}ni tahrirlash` : `Yangi ${label.toLowerCase()}`}>
            <div className="space-y-3">
                <Field label="Nomi" error={error}>
                    <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
                </Field>
                <Button onClick={save} loading={busy} disabled={!name.trim()}>
                    Saqlash
                </Button>
            </div>
        </Sheet>
    );
}

/* ---------- Mahsulotlar: belgilash va ommaviy o'tkazish ---------- */

export function GlobalProducts({
    category_id,
    brand_id,
    title,
    subtitle = 'Global katalog',
    action,
    onCount,
    refresh,
    initialSearch = '',
    children,
}: {
    category_id?: number | 'none';
    brand_id?: number | 'none';
    title: string;
    subtitle?: string;
    action?: ReactNode;
    onCount?: (n: number) => void;
    /** O'zgarsa — ro'yxat qayta yuklanadi (masalan, yangi mahsulot qo'shilgach). */
    refresh?: number;
    /** Hub qidiruvidan kelganda — qidiruv maydoni oldindan to'ldiriladi. */
    initialSearch?: string;
    children?: ReactNode;
}) {
    const toast = useToast();
    const [search, setSearch] = useState(initialSearch);
    const [picked, setPicked] = useState<Set<number>>(new Set());
    const [sheet, setSheet] = useState(false);
    const params: Record<string, unknown> = {};
    if (category_id !== undefined) params.category_id = category_id;
    if (brand_id !== undefined) params.brand_id = brand_id;
    if (search) params.search = search;
    const list = usePaged<ProductsIndex['products']['data'][number], ProductsIndex>(route('global-products.index'), params, (p) => p.products);

    useEffect(() => {
        if (refresh) list.state.reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refresh]);

    const total = list.state.data?.products.total;
    useEffect(() => {
        if (total !== undefined) onCount?.(total);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [total]);

    const allPicked = list.items.length > 0 && list.items.every((g) => picked.has(g.id));
    const toggle = (id: number) =>
        setPicked((s) => {
            const n = new Set(s);
            if (n.has(id)) n.delete(id);
            else n.add(id);
            return n;
        });
    const toggleAll = () =>
        setPicked((s) => {
            const n = new Set(s);
            list.items.forEach((g) => (allPicked ? n.delete(g.id) : n.add(g.id)));
            return n;
        });

    return (
        <Screen title={title} subtitle={subtitle} action={action}>
            <SearchBar value={search} onChange={setSearch} placeholder="Nomi yoki artikul…" />
            <Gate state={list.state}>
                {(p) =>
                    list.items.length === 0 ? (
                        <Empty text="Mahsulot topilmadi" />
                    ) : (
                        <Section
                            title={`${p.products.total} ta mahsulot`}
                            action={
                                <button type="button" onClick={toggleAll} className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                                    {allPicked ? 'Belgini olish' : 'Hammasini belgilash'}
                                </button>
                            }
                        >
                            {list.items.map((g) => (
                                <CheckRow
                                    key={g.id}
                                    title={
                                        <>
                                            {g.name} {!g.is_active && <Badge tone="red">nofaol</Badge>}
                                        </>
                                    }
                                    subtitle={[g.global_category?.name ?? 'Kategoriyasiz', g.brand?.name ?? 'Brendsiz', g.sku].filter(Boolean).join(' · ')}
                                    checked={picked.has(g.id)}
                                    onToggle={() => toggle(g.id)}
                                />
                            ))}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
            {picked.size > 0 && (
                <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-10">
                    <Button icon={<FolderInput className="size-5" />} onClick={() => setSheet(true)} className="shadow-lg">
                        O'tkazish ({picked.size})
                    </Button>
                </div>
            )}
            {sheet && list.state.data && (
                <AssignSheet
                    ids={[...picked]}
                    options={list.state.data}
                    onClose={() => setSheet(false)}
                    onDone={(msg) => {
                        toast.show(msg);
                        setSheet(false);
                        setPicked(new Set());
                        list.state.reload();
                    }}
                />
            )}
            {children}
        </Screen>
    );
}

function AssignSheet({ ids, options, onClose, onDone }: { ids: number[]; options: ProductsIndex; onClose: () => void; onDone: (msg: string) => void }) {
    const toast = useToast();
    const [kind, setKind] = useState<Kind>('category');
    const [value, setValue] = useState('');
    const [busy, setBusy] = useState(false);
    const list = kind === 'category' ? options.categoryOptions : options.brandOptions;

    const save = async () => {
        setBusy(true);
        const res = await send('post', route('global-products.bulk-assign'), { ids, field: kind, value_id: value === 'none' ? null : Number(value) });
        setBusy(false);
        if (!res.ok) {
            haptic('error');
            return toast.show(firstError(res) ?? 'Xatolik', 'error');
        }
        haptic('success');
        onDone(res.flash?.success ?? 'Saqlandi');
    };

    return (
        <Sheet open onClose={onClose} title={`${ids.length} ta mahsulotni o'tkazish`}>
            <div className="space-y-3">
                <Segmented<Kind>
                    value={kind}
                    onChange={(k) => (setKind(k), setValue(''))}
                    options={[
                        ['category', 'Kategoriyaga'],
                        ['brand', 'Brendga'],
                    ]}
                />
                <Field label={kind === 'category' ? 'Kategoriya' : 'Brend'} hint="Ro'yxatda yo'q bo'lsa — avval Global brendlar / kategoriyalar bo'limida qo'shing">
                    <Select value={value} onChange={(e) => setValue(e.target.value)}>
                        <option value="">Tanlang…</option>
                        <option value="none">{kind === 'category' ? '✕ Kategoriyani olib tashlash' : '✕ Brendni olib tashlash'}</option>
                        {list.map((o) => (
                            <option key={o.id} value={o.id}>
                                {o.name}
                            </option>
                        ))}
                    </Select>
                </Field>
                <Button onClick={save} loading={busy} disabled={!value}>
                    Qo'llash
                </Button>
            </div>
        </Sheet>
    );
}
