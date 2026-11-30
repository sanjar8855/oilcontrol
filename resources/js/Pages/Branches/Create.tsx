import BranchForm from '@/Components/BranchForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

export default function BranchesCreate() {
    return (
        <AppLayout title="Yangi filial">
            <PageHeader title="Yangi filial" description="Filiallar soni tarifingiz bilan cheklanadi" back={route('branches.index')} />
            <BranchForm />
        </AppLayout>
    );
}
