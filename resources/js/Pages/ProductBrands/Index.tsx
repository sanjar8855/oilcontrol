import { Link } from '@inertiajs/react';
import { ChevronRight, Tag } from 'lucide-react';
import { Card, EmptyState, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

interface BrandRow {
    id: number;
    name: string;
    products_count: number;
}

export default function ProductBrandsIndex({ brands }: { brands: BrandRow[] }) {
    return (
        <AppLayout title="Brendlar">
            <PageHeader title="Brendlar" description="Kompaniyangizdagi mahsulotlar brendlari" />
            {brands.length === 0 ? (
                <Card>
                    <EmptyState icon={<Tag className="size-6" />} title="Hali brendli mahsulot yo'q" description="Global katalogdan mahsulot qo'shsangiz, ularning brendlari shu yerda chiqadi." />
                </Card>
            ) : (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {brands.map((b) => (
                        <Link
                            key={b.id}
                            href={route('product-brands.show', b.id)}
                            className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-xs ring-1 ring-slate-200/70 transition hover:ring-amber-400 dark:bg-slate-900 dark:ring-slate-800"
                        >
                            <Tag className="size-4 shrink-0 text-amber-600" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold">{b.name}</p>
                                <p className="text-xs text-slate-500">{b.products_count} ta mahsulot</p>
                            </div>
                            <ChevronRight className="size-4 text-slate-300" />
                        </Link>
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
