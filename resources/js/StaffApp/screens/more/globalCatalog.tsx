import { AlertTriangle, BookOpen, FolderInput, FolderTree, Plus, Tag } from 'lucide-react';
import { useState } from 'react';
import { usePage, usePaged, useToast } from '../../lib/hooks';
import { firstError, send } from '../../lib/http';
import { useNav } from '../../lib/nav';
import { haptic } from '../../lib/telegram';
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
    brands: (Named & { products_count: number })[];
    emptyCategories: (Named & { is_active: boolean })[];
    emptyBrands: Named[];
};

type ProductsIndex = {
    products: Paged<{ id: number; name: string; sku: string | null; unit: string; is_active: boolean; global_category?: Named | null; brand?: Named | null }>;
    uncategorizedCount: number;
    unbrandedCount: number;
    categoryOptions: Named[];
    brandOptions: Named[];
};

const count = (n: number) => <span className="text-sm font-semibold text-slate-500">{n}</span>;

/* ---------- Kategoriya va brendlar ---------- */

export function GlobalCatalog() {
    const nav = useNav();
    const state = usePage<CatalogIndex>(route('global-categories.index'));
    const stats = usePage<ProductsIndex>(route('global-products.index'));
    const [edit, setEdit] = useState<{ kind: Kind; item?: Named } | null>(null);
    const [menu, setMenu] = useState<{ kind: Kind; item: Named } | null>(null);
    const [addMenu, setAddMenu] = useState(false);

    const open = (kind: Kind, item: Named) => setMenu({ kind, item });
    const reload = () => (state.reload(), stats.reload());

    return (
        <Screen
            title="Global katalog"
            subtitle="Barcha ustaxonalar uchun umumiy"
            action={
                <IconButton onClick={() => setAddMenu(true)} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <Section>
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
            <Gate state={state}>
                {(p) => (
                    <>
                        <Section title="Kategoriyalar">
                            {p.categories.map((c) => (
                                <Row
                                    key={c.id}
                                    icon={<FolderTree className="size-4" />}
                                    title={c.name}
                                    subtitle={c.is_active ? undefined : 'Nofaol'}
                                    right={count(c.global_products_count)}
                                    onClick={() => open('category', c)}
                                />
                            ))}
                            {p.emptyCategories.map((c) => (
                                <Row key={c.id} icon={<FolderTree className="size-4" />} title={c.name} subtitle="Mahsulot yo'q" right={count(0)} onClick={() => open('category', c)} />
                            ))}
                            {p.categories.length + p.emptyCategories.length === 0 && <Empty text="Kategoriya yo'q" />}
                        </Section>
                        <Section title="Brendlar">
                            {p.brands.map((b) => (
                                <Row key={b.id} icon={<Tag className="size-4" />} title={b.name} right={count(b.products_count)} onClick={() => open('brand', b)} />
                            ))}
                            {p.emptyBrands.map((b) => (
                                <Row key={b.id} icon={<Tag className="size-4" />} title={b.name} subtitle="Mahsulot yo'q" right={count(0)} onClick={() => open('brand', b)} />
                            ))}
                            {p.brands.length + p.emptyBrands.length === 0 && <Empty text="Brend yo'q" />}
                        </Section>
                    </>
                )}
            </Gate>

            <Sheet open={addMenu} onClose={() => setAddMenu(false)} title="Qo'shish">
                <Section>
                    <Row icon={<FolderTree className="size-4" />} title="Yangi kategoriya" onClick={() => (setAddMenu(false), setEdit({ kind: 'category' }))} />
                    <Row icon={<Tag className="size-4" />} title="Yangi brend" onClick={() => (setAddMenu(false), setEdit({ kind: 'brand' }))} />
                </Section>
            </Sheet>

            {menu && (
                <Sheet open onClose={() => setMenu(null)} title={menu.item.name}>
                    <Section>
                        <Row
                            icon={<BookOpen className="size-4" />}
                            title="Mahsulotlarni ko'rish"
                            onClick={() => {
                                setMenu(null);
                                nav.push('globalProducts', { [menu.kind === 'brand' ? 'brand_id' : 'category_id']: menu.item.id, title: menu.item.name });
                            }}
                        />
                        <Row icon={<FolderInput className="size-4" />} title="Nomini o'zgartirish" onClick={() => (setMenu(null), setEdit(menu))} />
                    </Section>
                </Sheet>
            )}

            {edit && <NameSheet kind={edit.kind} item={edit.item} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), reload())} />}
        </Screen>
    );
}

function NameSheet({ kind, item, onClose, onSaved }: { kind: Kind; item?: Named; onClose: () => void; onSaved: () => void }) {
    const toast = useToast();
    const [name, setName] = useState(item?.name ?? '');
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);
    const label = kind === 'brand' ? 'Brend' : 'Kategoriya';

    const save = async () => {
        setBusy(true);
        const url =
            kind === 'brand' ? (item ? route('brands.update', item.id) : route('brands.store')) : item ? route('global-categories.update', item.id) : route('global-categories.store');
        const res = await send(item ? 'put' : 'post', url, item && kind === 'category' ? { name, is_active: (item as Named & { is_active?: boolean }).is_active ?? true } : { name });
        setBusy(false);
        if (!res.ok) {
            haptic('error');
            setError(res.errors.name ?? firstError(res) ?? 'Xatolik');
            return;
        }
        haptic('success');
        toast.show(res.flash?.success ?? 'Saqlandi');
        onSaved();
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

export function GlobalProducts({ category_id, brand_id, title }: { category_id?: number | 'none'; brand_id?: number | 'none'; title: string }) {
    const toast = useToast();
    const [search, setSearch] = useState('');
    const [picked, setPicked] = useState<Set<number>>(new Set());
    const [sheet, setSheet] = useState(false);
    const params: Record<string, unknown> = {};
    if (category_id !== undefined) params.category_id = category_id;
    if (brand_id !== undefined) params.brand_id = brand_id;
    if (search) params.search = search;
    const list = usePaged<ProductsIndex['products']['data'][number], ProductsIndex>(route('global-products.index'), params, (p) => p.products);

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
        <Screen title={title} subtitle="Global katalog">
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
                <Field label={kind === 'category' ? 'Kategoriya' : 'Brend'} hint="Ro'yxatda yo'q bo'lsa — avval Global katalog sahifasida qo'shing">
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
