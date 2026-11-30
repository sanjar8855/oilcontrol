import { Link } from '@inertiajs/react';
import { Eye, FileSpreadsheet, FileText, FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Category, Paginated } from '@/types';

export default function CategoriesIndex({ categories }: { categories: Paginated<Category> }) {
    return (
        <AppLayout title="Kategoriyalar">
            <PageHeader
                title="Kategoriyalar"
                description="Mahsulot va xarajat kategoriyalari"
                actions={
                    <>
                        <a href={route('categories.export.excel')} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                            <FileSpreadsheet className="size-4 text-emerald-600" /> Excel
                        </a>
                        <a href={route('categories.export.pdf')} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                            <FileText className="size-4 text-red-600" /> PDF
                        </a>
                        <LinkButton href={route('categories.create')} variant="primary" icon={<Plus className="size-4" />}>
                            Yangi kategoriya
                        </LinkButton>
                    </>
                }
            />
            <Card className="overflow-hidden">
                {categories.data.length === 0 ? (
                    <EmptyState icon={<FolderTree className="size-6" />} title="Kategoriyalar yo'q" />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Nomi</Th>
                                <Th>Turi</Th>
                                <Th align="right">Mahsulotlar</Th>
                                <Th>Holat</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {categories.data.map((category) => (
                                <Tr key={category.id}>
                                    <Td>
                                        <Link href={route('categories.show', category.id)} className="font-semibold hover:text-amber-600">
                                            {category.name}
                                        </Link>
                                        {category.description && <div className="text-xs text-slate-500">{category.description}</div>}
                                    </Td>
                                    <Td>{category.type === 'expense' ? <Badge tone="violet">Xarajat</Badge> : <Badge tone="sky">Mahsulot</Badge>}</Td>
                                    <Td align="right">{category.products_count ?? 0} ta</Td>
                                    <Td>{category.is_active ? <Badge tone="emerald">Faol</Badge> : <Badge>Nofaol</Badge>}</Td>
                                    <Td align="right">
                                        <div className="flex justify-end gap-1">
                                            <LinkButton href={route('categories.show', category.id)} variant="ghost" size="sm" icon={<Eye className="size-4" />} title="Ko'rish" />
                                            <LinkButton href={route('categories.edit', category.id)} variant="ghost" size="sm" icon={<Pencil className="size-4" />} title="Tahrirlash" />
                                            <button
                                                type="button"
                                                title="O'chirish"
                                                onClick={() => confirmDelete(route('categories.destroy', category.id), `${category.name} kategoriyasini o'chirmoqchimisiz?`)}
                                                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                    </Td>
                                </Tr>
                            ))}
                        </tbody>
                    </Table>
                )}
                <Pagination links={categories.links} />
            </Card>
        </AppLayout>
    );
}
