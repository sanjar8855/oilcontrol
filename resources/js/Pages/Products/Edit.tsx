import ProductForm from '@/Components/ProductForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Category, Product, Supplier } from '@/types';

export default function ProductsEdit({ product, categories, suppliers }: { product: Product; categories: Category[]; suppliers: Supplier[] }) {
    return (
        <AppLayout title={`${product.name} — tahrirlash`}>
            <PageHeader title={`${product.name} — tahrirlash`} description="Qoldiqni o'zgartirish uchun «Kirim / chiqim» bo'limidan foydalaning" back={route('products.show', product.id)} />
            <ProductForm product={product} categories={categories} suppliers={suppliers} />
        </AppLayout>
    );
}
