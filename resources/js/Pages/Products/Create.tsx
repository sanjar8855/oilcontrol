import ProductForm from '@/Components/ProductForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Category, Supplier } from '@/types';

export default function ProductsCreate({ categories, suppliers, globalCategoryNames, brandNames }: { categories: Category[]; suppliers: Supplier[]; globalCategoryNames: string[]; brandNames: string[] }) {
    return (
        <AppLayout title="Yangi mahsulot">
            <PageHeader title="Yangi mahsulot" description="Tayyor nomlar uchun global katalogdan nusxa olish ham mumkin" back={route('products.index')} />
            <ProductForm categories={categories} suppliers={suppliers} globalCategoryNames={globalCategoryNames} brandNames={brandNames} />
        </AppLayout>
    );
}
