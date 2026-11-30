import UserForm from '@/Components/UserForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Branch } from '@/types';

export default function UsersCreate({ branches, roles }: { branches: Branch[]; roles: { value: string; label: string }[] }) {
    return (
        <AppLayout title="Yangi xodim">
            <PageHeader title="Yangi xodim" description="Xodim telefon raqami va parol bilan tizimga kiradi" back={route('users.index')} />
            <UserForm branches={branches} roles={roles} />
        </AppLayout>
    );
}
