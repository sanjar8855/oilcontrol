import { router } from '@inertiajs/react';
import { Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import BrandTile from '@/Components/BrandTile';
import GlobalTaxonModal, { deleteTaxon, type Taxon } from '@/Components/GlobalTaxonModal';
import { Button, Card, confirmDelete, EmptyState, Input, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

interface Props {
    brands: { id: number; name: string; is_active: boolean; products_count: number }[];
}

const iconBtn = 'rounded-md bg-white/90 p-1.5 text-slate-400 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/90 dark:ring-slate-700';

export default function BrandsIndex({ brands }: Props) {
    const [editing, setEditing] = useState<Taxon | 'new' | null>(null);
    const [search, setSearch] = useState('');
    const q = search.trim().toLowerCase();
    const shown = q ? brands.filter((b) => b.name.toLowerCase().includes(q)) : brands;

    return (
        <AppLayout title="Global brendlar">
            <PageHeader
                title="Global brendlar"
                description={`${brands.length} ta brend · mahsulotlar soni bo'yicha tartiblangan. Ochib, ichidagi mahsulotlarni ko'ring.`}
                actions={
                    <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
                        Yangi brend
                    </Button>
                }
            />

            {brands.length > 12 && (
                <Card className="p-4">
                    <div className="relative max-w-sm">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Brend nomi…" className="pl-9" />
                    </div>
                </Card>
            )}

            {shown.length === 0 ? (
                <Card>
                    <EmptyState icon={<Tag className="size-6" />} title={q ? 'Topilmadi' : "Brendlar yo'q"} />
                </Card>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {shown.map((b) => (
                        <BrandTile
                            key={b.id}
                            name={b.name}
                            count={b.products_count}
                            inactive={!b.is_active}
                            onClick={() => router.get(route('global-products.index', { brand_id: b.id }))}
                            actions={
                                <>
                                    <button type="button" onClick={() => setEditing(b)} className={`${iconBtn} hover:text-slate-700`} title="Tahrirlash">
                                        <Pencil className="size-3.5" />
                                    </button>
                                    <button type="button" onClick={() => deleteTaxon('brand', b, b.products_count, confirmDelete)} className={`${iconBtn} hover:text-red-600`} title="O'chirish">
                                        <Trash2 className="size-3.5" />
                                    </button>
                                </>
                            }
                        />
                    ))}
                </div>
            )}

            <GlobalTaxonModal kind="brand" target={editing} onClose={() => setEditing(null)} />
        </AppLayout>
    );
}
