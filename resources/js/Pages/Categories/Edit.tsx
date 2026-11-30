import CategoryForm from '@/Components/CategoryForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Category } from '@/types';

export default function CategoriesEdit({ category }: { category: Category }) {
    return (
        <AppLayout title={`${category.name} — tahrirlash`}>
            <PageHeader title={`${category.name} — tahrirlash`} back={route('categories.show', category.id)} />
            <CategoryForm category={category} />
        </AppLayout>
    );
}
