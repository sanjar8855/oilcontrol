import { PageHeader } from '@/Components/ui';
import VehicleForm from '@/Components/VehicleForm';
import AppLayout from '@/Layouts/AppLayout';
import type { CarMakeGroup } from '@/types';

export default function VehiclesCreate({
    clients,
    selectedClientId,
    carMakeGroups,
}: {
    clients: { id: number; name: string }[];
    selectedClientId: string | null;
    carMakeGroups: CarMakeGroup[];
}) {
    const back = selectedClientId ? route('clients.show', selectedClientId) : route('vehicles.index');
    return (
        <AppLayout title="Yangi avtomobil">
            <PageHeader title="Yangi avtomobil" back={back} />
            <VehicleForm clients={clients} carMakeGroups={carMakeGroups} selectedClientId={selectedClientId} cancelHref={back} />
        </AppLayout>
    );
}
