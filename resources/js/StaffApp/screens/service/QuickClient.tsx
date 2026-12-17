import { useAfterSave } from '../../lib/hooks';
import { normalizePlate } from '@/lib/format';
import { useNav } from '../../lib/nav';
import FormScreen from '../FormScreen';
import { makeOptions, type CarMakeGroup } from '../more/vehicles';

/** Qidiruv matni telefonga o'xshasa — telefon maydoniga, aks holda avtoraqamga tushadi. */
function fromQuery(q?: string): { phone: string; plate_number: string } {
    const t = (q ?? '').trim();
    if (!t) return { phone: '+998', plate_number: '' };
    const digits = t.replace(/\D/g, '');
    if (/^\+?[\d\s()-]+$/.test(t) && digits.length >= 7) {
        return { phone: digits.length === 9 ? `+998${digits}` : `+${digits}`, plate_number: '' };
    }
    return { phone: '+998', plate_number: normalizePlate(t) };
}

/** Tezkor: yangi mijoz + mashina (clients.store-with-vehicle). Saqlangach — mashina sahifasi. */
export default function QuickClient({ forPos, prefill }: { forPos?: boolean; prefill?: string }) {
    const nav = useNav();
    const after = useAfterSave();

    return (
        <FormScreen<Record<string, unknown>, { carMakeGroups: CarMakeGroup[] }>
            title="Yangi mijoz"
            load={route('clients.create')}
            method="post"
            url={route('clients.store-with-vehicle')}
            initial={() => ({ name: '', ...fromQuery(prefill), make: '', avg_daily_km: '' })}
            fields={(p) => [
                { name: 'name', label: 'Mijoz ismi', required: true },
                { name: 'phone', label: 'Telefon raqami', type: 'tel', required: true },
                { name: 'plate_number', label: 'Avtoraqam', required: true, placeholder: '01A123BC', transform: normalizePlate },
                { name: 'avg_daily_km', label: 'Kuniga taxminan necha km yuradi', type: 'number', hint: 'Keyingi servis eslatmasini hisoblash uchun' },
                { name: 'make', label: 'Mashina markasi', type: 'select', searchable: true, empty: 'Tanlang', options: makeOptions(p.carMakeGroups) },
            ]}
            payload={(d) => ({ ...d, plate_number: normalizePlate(String(d.plate_number)), make: d.make || null, avg_daily_km: d.avg_daily_km === '' ? null : Number(d.avg_daily_km) })}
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
