import { PageHeader } from '@/Components/ui';
import WorkshopForm from '@/Components/WorkshopForm';
import AppLayout from '@/Layouts/AppLayout';
import type { Workshop } from '@/types';

export default function WorkshopsEdit({ workshop }: { workshop: Workshop }) {
    return (
        <AppLayout title={`${workshop.name} — tahrirlash`}>
            <PageHeader title={`${workshop.name} — tahrirlash`} back={route('workshops.show', workshop.id)} />
            <WorkshopForm workshop={workshop} />
        </AppLayout>
    );
}
