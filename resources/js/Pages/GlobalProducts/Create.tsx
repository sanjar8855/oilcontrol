import GlobalProductForm, { type GlobalProductDefaults } from '@/Components/GlobalProductForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

export default function GlobalProductsCreate({
    categoryNames,
    brands,
    viscosityOptions,
    defaults,
}: {
    categoryNames: string[];
    brands: { id: number; name: string }[];
    viscosityOptions: string[];
    defaults?: GlobalProductDefaults;
}) {
    // Brend / kategoriya sahifasidan kelingan bo'lsa — "orqaga" o'sha sahifaga.
    const back =
        defaults?.return_to === 'brand' && defaults.brand_id
            ? route('global-products.index', { brand_id: defaults.brand_id })
            : defaults?.return_to === 'category' && defaults.category_id
              ? route('global-products.index', { category_id: defaults.category_id })
              : route('global-products.index');
    const context = defaults?.return_to === 'brand' ? brands.find((b) => b.id === defaults.brand_id)?.name : defaults?.return_to === 'category' ? defaults.category_name : null;

    return (
        <AppLayout title="Yangi global mahsulot">
            <PageHeader title={context ? `${context} — mahsulot qo'shish` : "Katalogga mahsulot qo'shish"} back={back} />
            <GlobalProductForm categoryNames={categoryNames} brands={brands} viscosityOptions={viscosityOptions} defaults={defaults} cancelHref={back} />
        </AppLayout>
    );
}
