import BranchForm from '@/Components/BranchForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Branch } from '@/types';

export default function BranchesEdit({ branch }: { branch: Branch }) {
    return (
        <AppLayout title={`${branch.name} — tahrirlash`}>
            <PageHeader title={`${branch.name} — tahrirlash`} back={route('branches.index')} />
            <BranchForm branch={branch} />
        </AppLayout>
    );
}
