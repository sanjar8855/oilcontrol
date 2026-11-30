import SupplierForm from '@/Components/SupplierForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Supplier } from '@/types';

export default function SuppliersEdit({ supplier }: { supplier: Supplier }) {
    return (
        <AppLayout title={`${supplier.name} — tahrirlash`}>
            <PageHeader title={`${supplier.name} — tahrirlash`} back={route('suppliers.show', supplier.id)} />
            <SupplierForm supplier={supplier} />
        </AppLayout>
    );
}
