import ServicePos, { type PosProduct, type PosVehicleOption } from '@/Components/ServicePos';
import { Alert, LinkButton, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';

export default function ServiceLogsCreate({
    vehicles,
    products,
    selectedVehicleId,
}: {
    vehicles: PosVehicleOption[];
    products: PosProduct[];
    selectedVehicleId: string | null;
}) {
    return (
        <AppLayout title="Yangi servis">
            <PageHeader title="Yangi servis yozuvi" description="Avtomobilni tanlang, mahsulotlarni qo'shing va to'lovni kiriting" back={route('service-logs.index')} />

            {vehicles.length === 0 ? (
                <Alert tone="amber">
                    Avval mijoz va avtomobil qo'shing.{' '}
                    <LinkButton href={route('clients.create')} size="sm" variant="primary" className="ml-2">
                        Mijoz qo'shish
                    </LinkButton>
                </Alert>
            ) : (
                <ServicePos vehicleId={selectedVehicleId ? Number(selectedVehicleId) : null} vehicles={vehicles} products={products} />
            )}
        </AppLayout>
    );
}
