import { useAfterSave } from '../../lib/hooks';
import { useNav } from '../../lib/nav';
import FormScreen from '../FormScreen';
import { makeOptions, type CarMakeGroup } from '../more/vehicles';

/** Tezkor: yangi mijoz + mashina (clients.store-with-vehicle). */
export default function QuickClient({ forPos }: { forPos?: boolean }) {
    const nav = useNav();
    const after = useAfterSave();

    return (
        <FormScreen<Record<string, unknown>, { carMakeGroups: CarMakeGroup[] }>
            title="Yangi mijoz"
            load={route('clients.create')}
            method="post"
            url={route('clients.store-with-vehicle')}
            initial={() => ({ name: '', phone: '+998', plate_number: '', make: '', avg_daily_km: '' })}
            fields={(p) => [
                { name: 'name', label: 'Mijoz ismi', required: true },
                { name: 'phone', label: 'Telefon', type: 'tel', required: true },
                { name: 'plate_number', label: 'Davlat raqami', required: true, placeholder: '01 A 123 BC' },
                { name: 'make', label: 'Mashina', type: 'select', empty: 'Tanlang', options: makeOptions(p.carMakeGroups) },
                { name: 'avg_daily_km', label: 'Kuniga ~km', type: 'number', hint: 'Eslatma sanasini hisoblash uchun' },
            ]}
            payload={(d) => ({ ...d, make: d.make || null, avg_daily_km: d.avg_daily_km === '' ? null : Number(d.avg_daily_km) })}
            onSaved={(res) => {
                const id = Number(/\/vehicles\/(\d+)/.exec(res.redirect ?? '')?.[1]);
                if (forPos && id) {
                    nav.pop();
                    nav.replace('newService', { vehicleId: id });
                } else after(res);
            }}
        />
    );
}
