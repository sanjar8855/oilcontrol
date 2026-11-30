import CategoryForm from '@/Components/CategoryForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

export default function CategoriesCreate() {
    return (
        <AppLayout title="Yangi kategoriya">
            <PageHeader title="Yangi kategoriya" back={route('categories.index')} />
            <CategoryForm />
        </AppLayout>
    );
}
