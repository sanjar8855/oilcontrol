import GlobalProductForm from '@/Components/GlobalProductForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

export default function GlobalProductsCreate({ categoryNames, brands }: { categoryNames: string[]; brands: { id: number; name: string }[] }) {
    return (
        <AppLayout title="Yangi global mahsulot">
            <PageHeader title="Katalogga mahsulot qo'shish" back={route('global-products.index')} />
            <GlobalProductForm categoryNames={categoryNames} brands={brands} />
        </AppLayout>
    );
}
