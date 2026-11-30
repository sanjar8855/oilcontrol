import SupplierForm from '@/Components/SupplierForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

export default function SuppliersCreate() {
    return (
        <AppLayout title="Yangi ta'minotchi">
            <PageHeader title="Yangi ta'minotchi" back={route('suppliers.index')} />
            <SupplierForm />
        </AppLayout>
    );
}
