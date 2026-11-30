import { PageHeader } from '@/Components/ui';
import VehicleForm from '@/Components/VehicleForm';
import AppLayout from '@/Layouts/AppLayout';
import type { CarMakeGroup, Vehicle } from '@/types';

export default function VehiclesEdit({ vehicle, clients, carMakeGroups }: { vehicle: Vehicle; clients: { id: number; name: string }[]; carMakeGroups: CarMakeGroup[] }) {
    const title = `${vehicle.make} ${vehicle.model ?? ''} — tahrirlash`;
    return (
        <AppLayout title={title}>
            <PageHeader title={title} back={route('vehicles.show', vehicle.id)} />
            <VehicleForm vehicle={vehicle} clients={clients} carMakeGroups={carMakeGroups} cancelHref={route('vehicles.show', vehicle.id)} />
        </AppLayout>
    );
}
