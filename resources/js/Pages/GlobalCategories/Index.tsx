import { Link } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import GlobalTaxonModal, { deleteTaxon, type Taxon } from '@/Components/GlobalTaxonModal';
import { Badge, Button, Card, confirmDelete, EmptyState, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

interface Category extends Taxon {
    is_active: boolean;
    count: number;
}

interface Props {
    categories: (Category & { global_products_count: number })[];
    emptyCategories: { id: number; name: string; is_active: boolean }[];
}

export default function GlobalCategoriesIndex({ categories, emptyCategories }: Props) {
    const [editing, setEditing] = useState<Taxon | 'new' | null>(null);
    const all: Category[] = [...categories.map((c) => ({ ...c, count: c.global_products_count })), ...emptyCategories.map((c) => ({ ...c, count: 0 }))];

    return (
        <AppLayout title="Global kategoriyalar">
            <PageHeader
                title="Global kategoriyalar"
                description="Mahsulotlar soni bo'yicha tartiblangan. Ochib, ichidagi mahsulotlarni ko'ring va boshqa kategoriyaga o'tkazing."
                actions={
                    <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
                        Yangi kategoriya
                    </Button>
                }
            />
            <TaxonList kind="category" items={all} onEdit={setEditing} />
            <GlobalTaxonModal kind="category" target={editing} onClose={() => setEditing(null)} />
        </AppLayout>
    );
}

export function TaxonList({ kind, items, onEdit }: { kind: 'category' | 'brand'; items: (Taxon & { count: number })[]; onEdit: (t: Taxon) => void }) {
    const param = kind === 'brand' ? 'brand_id' : 'category_id';
    return (
        <Card className="overflow-hidden">
            {items.length === 0 ? (
                <EmptyState title={kind === 'brand' ? "Brendlar yo'q" : "Kategoriyalar yo'q"} />
            ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {items.map((t) => (
                        <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <Link href={route('global-products.index', { [param]: t.id })} className="flex min-w-0 flex-1 items-center gap-2 hover:text-amber-600">
                                <span className="truncate font-medium">{t.name}</span>
                                {t.is_active === false && <Badge>Nofaol</Badge>}
                            </Link>
                            <div className="flex shrink-0 items-center gap-1">
                                <span className={`mr-2 text-xs ${t.count ? 'text-slate-500' : 'text-slate-400 italic'}`}>{t.count ? `${t.count} ta mahsulot` : "mahsulot yo'q"}</span>
                                <button type="button" onClick={() => onEdit(t)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" title="Tahrirlash">
                                    <Pencil className="size-3.5" />
                                </button>
                                <button type="button" onClick={() => deleteTaxon(kind, t, t.count, confirmDelete)} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30" title="O'chirish">
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}
