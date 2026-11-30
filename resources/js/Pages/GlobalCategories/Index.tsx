import { Link, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardHeader, Checkbox, confirmDelete, EmptyState, Field, Input, Modal, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

interface Category {
    id: number;
    name: string;
    is_active: boolean;
    global_products_count: number;
}

export default function GlobalCategoriesIndex({ categories, brands }: { categories: Category[]; brands: { id: number; name: string; products_count: number }[] }) {
    const [editing, setEditing] = useState<Category | 'new' | null>(null);
    const form = useForm({ name: '', is_active: true });

    const open = (value: Category | 'new') => {
        form.clearErrors();
        form.setData(value === 'new' ? { name: '', is_active: true } : { name: value.name, is_active: value.is_active });
        setEditing(value);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => setEditing(null) };
        if (editing && editing !== 'new') form.put(route('global-categories.update', editing.id), options);
        else form.post(route('global-categories.store'), options);
    };

    return (
        <AppLayout title="Global kategoriyalar">
            <PageHeader
                title="Global kategoriyalar va brendlar"
                description="Mahsulotlar soni bo'yicha tartiblangan"
                actions={
                    <Button icon={<Plus className="size-4" />} onClick={() => open('new')}>
                        Yangi kategoriya
                    </Button>
                }
            />

            {brands.length > 0 && (
                <Card>
                    <CardHeader title="Brendlar" />
                    <div className="flex flex-wrap gap-2 p-5">
                        {brands.map((brand) => (
                            <Link
                                key={brand.id}
                                href={route('global-products.index', { brand_id: brand.id })}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:border-amber-500 dark:border-slate-700"
                            >
                                <span className="font-semibold">{brand.name}</span> <span className="text-xs text-slate-500">{brand.products_count}</span>
                            </Link>
                        ))}
                    </div>
                </Card>
            )}

            <Card className="overflow-hidden">
                <CardHeader title="Kategoriyalar" />
                {categories.length === 0 ? (
                    <EmptyState title="Kategoriyalar yo'q" />
                ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {categories.map((category) => (
                            <li key={category.id} className="flex items-center justify-between gap-3 px-5 py-3">
                                <Link href={route('global-products.index', { category_id: category.id })} className="flex items-center gap-2 hover:text-amber-600">
                                    <span className="font-medium">{category.name}</span>
                                    {!category.is_active && <Badge>Nofaol</Badge>}
                                </Link>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-500">{category.global_products_count} ta mahsulot</span>
                                    <button type="button" onClick={() => open(category)} className="rounded p-1.5 text-slate-400 hover:text-slate-700" title="Tahrirlash">
                                        <Pencil className="size-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => confirmDelete(route('global-categories.destroy', category.id), `"${category.name}" kategoriyasini o'chirmoqchimisiz?`)}
                                        className="rounded p-1.5 text-slate-400 hover:text-red-600"
                                        title="O'chirish"
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>

            <Modal
                open={editing !== null}
                onClose={() => setEditing(null)}
                title={editing === 'new' ? 'Yangi kategoriya' : 'Kategoriyani tahrirlash'}
                size="sm"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setEditing(null)}>
                            Bekor qilish
                        </Button>
                        <Button type="submit" form="global-category-form" loading={form.processing}>
                            Saqlash
                        </Button>
                    </>
                }
            >
                <form id="global-category-form" onSubmit={submit} className="space-y-4">
                    <Field label="Nomi" error={form.errors.name} required>
                        <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} autoFocus required />
                    </Field>
                    {editing !== 'new' && <Checkbox label="Faol" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />}
                </form>
            </Modal>
        </AppLayout>
    );
}
