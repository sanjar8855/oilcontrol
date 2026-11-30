import UserForm from '@/Components/UserForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Branch, User } from '@/types';

export default function UsersEdit({ user, branches, roles }: { user: User; branches: Branch[]; roles: { value: string; label: string }[] }) {
    return (
        <AppLayout title={`${user.name} — tahrirlash`}>
            <PageHeader title={`${user.name} — tahrirlash`} back={route('users.show', user.id)} />
            <UserForm user={user} branches={branches} roles={roles} />
        </AppLayout>
    );
}
