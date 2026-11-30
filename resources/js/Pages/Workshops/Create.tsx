import { PageHeader } from '@/Components/ui';
import WorkshopForm from '@/Components/WorkshopForm';
import AppLayout from '@/Layouts/AppLayout';

export default function WorkshopsCreate() {
    return (
        <AppLayout title="Yangi kompaniya">
            <PageHeader title="Yangi kompaniya" description="Kompaniya va uning direktori birga yaratiladi" back={route('workshops.index')} />
            <WorkshopForm />
        </AppLayout>
    );
}
