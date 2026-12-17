import { useAfterSave, usePage } from '../../lib/hooks';
import { useNav } from '../../lib/nav';
import { Button, Empty, Gate, Screen } from '../../ui';
import PosForm, { type PosCategory, type PosProduct, type PosVehicle } from './Pos';

export default function NewService({ vehicleId }: { vehicleId?: number }) {
    const nav = useNav();
    const after = useAfterSave();
    const state = usePage<{ vehicles: PosVehicle[]; products: PosProduct[]; categories?: PosCategory[] }>(route('service-logs.create'), vehicleId ? { vehicle_id: vehicleId } : undefined);

    return (
        <Screen title="Yangi servis">
            <Gate state={state}>
                {(p) =>
                    p.vehicles.length === 0 ? (
                        <Empty text="Avval mijoz va mashina qo'shing">
                            <Button onClick={() => nav.push('quickClient', { forPos: true })}>Mijoz qo'shish</Button>
                        </Empty>
                    ) : (
                        <PosForm
                            key={vehicleId ?? 0}
                            vehicles={p.vehicles}
                            products={p.products}
                            categories={p.categories}
                            initialVehicleId={vehicleId ?? null}
                            onAddClient={() => nav.push('quickClient', { forPos: true })}
                            onSaved={(res) => after(res)}
                        />
                    )
                }
            </Gate>
        </Screen>
    );
}
