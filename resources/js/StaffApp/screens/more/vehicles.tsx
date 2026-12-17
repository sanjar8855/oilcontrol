import { Car, Pencil, Plus, Trash2, Wrench } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatKm, formatMoney, normalizePlate } from '@/lib/format';
import type { Client, Vehicle } from '@/types';
import { str } from '../../form';
import { useAction, usePage, usePaged } from '../../lib/hooks';
import { useNav } from '../../lib/nav';
import { confirmAsk } from '../../lib/telegram';
import { Button, Empty, Gate, IconButton, Info, LoadMore, Row, Screen, SearchBar, Section } from '../../ui';
import FormScreen from '../FormScreen';
import { ServiceRow } from '../service/ServiceHome';

export type CarMakeGroup = { label: string; options: { value: string; label: string }[] };

/** Saytdagi CarMakeSelect bilan bir xil qiymatlar (option.value), yorliq "Chevrolet Cobalt". */
export const makeOptions = (groups: CarMakeGroup[], current = ''): [string, string][] => {
    const opts = groups.flatMap((g) => g.options.map((o) => [o.value, `${g.label} ${o.label}`] as [string, string]));
    return current && !opts.some(([v]) => v === current) ? [[current, current], ...opts] : opts;
};

export function Vehicles() {
    const nav = useNav();
    const [search, setSearch] = useState('');
    const list = usePaged<Vehicle, { vehicles: { data: Vehicle[]; current_page: number; last_page: number; total: number } }>(
        route('vehicles.index'),
        search ? { search } : {},
        (p) => p.vehicles,
    );
    return (
        <Screen
            title="Mashinalar"
            action={
                <IconButton onClick={() => nav.push('vehicleForm')} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <SearchBar value={search} onChange={setSearch} placeholder="Raqam, marka yoki mijoz…" />
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty icon={<Car className="size-6" />} text="Mashina topilmadi" />
                    ) : (
                        <Section>
                            {list.items.map((v) => (
                                <Row
                                    key={v.id}
                                    title={`${v.make} ${v.model ?? ''}`}
                                    subtitle={`${v.plate_number ?? '—'} · ${v.client?.name ?? ''}`}
                                    rightSub={v.latest_service ? formatDate(v.latest_service.service_date) : undefined}
                                    onClick={() => nav.push('vehicleShow', { id: v.id })}
                                />
                            ))}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function VehicleShow({ id }: { id: number }) {
    const nav = useNav();
    const action = useAction();
    const state = usePage<{ vehicle: Vehicle & { client: Client } }>(route('vehicles.show', id));
    const remove = async () => {
        if (await confirmAsk("Mashina va uning servis tarixini o'chirmoqchimisiz?")) await action('delete', route('vehicles.destroy', id));
    };

    return (
        <Screen
            title="Mashina"
            action={
                <>
                    <IconButton onClick={() => nav.push('vehicleForm', { id })} label="Tahrirlash">
                        <Pencil className="size-5" />
                    </IconButton>
                    <IconButton onClick={remove} label="O'chirish">
                        <Trash2 className="size-5 text-red-500" />
                    </IconButton>
                </>
            }
        >
            <Gate state={state}>
                {({ vehicle: v }) => {
                    const last = v.service_logs?.[0];
                    return (
                        <>
                            <Button icon={<Wrench className="size-5" />} onClick={() => nav.push('newService', { vehicleId: v.id })}>
                                Servis qo'shish
                            </Button>
                            <Section>
                                <Info
                                    items={[
                                        ['Mashina', `${v.make} ${v.model ?? ''}`],
                                        ['Davlat raqami', v.plate_number],
                                        ['Yili', v.year],
                                        ['VIN', v.vin],
                                        ["Oyiga o'rtacha", v.avg_monthly_km ? formatKm(v.avg_monthly_km) : null],
                                        ['Oxirgi probeg', last ? formatKm(last.odometer_reading) : null],
                                        ['Keyingi servis', last ? formatKm(last.odometer_reading + last.next_service_km) : null],
                                    ]}
                                />
                            </Section>
                            <Section title="Mijoz">
                                <Row title={v.client.name} subtitle={v.client.phone} onClick={() => nav.push('clientShow', { id: v.client.id })} />
                            </Section>
                            {(v.service_logs ?? []).length > 0 && (
                                <Section title="Servis tarixi">
                                    {(v.service_logs ?? []).map((s) => (
                                        <ServiceRow key={s.id} s={{ ...s, vehicle: undefined }} onClick={() => nav.push('serviceShow', { id: s.id })} />
                                    ))}
                                </Section>
                            )}
                            <p className="text-center text-xs text-slate-400">Jami: {formatMoney((v.service_logs ?? []).reduce((a, s) => a + Number(s.total_amount ?? 0), 0))}</p>
                        </>
                    );
                }}
            </Gate>
        </Screen>
    );
}

type VehicleFormProps = { vehicle?: Vehicle; clients: { id: number; name: string }[]; carMakeGroups: CarMakeGroup[]; selectedClientId?: number | string | null };

export function VehicleForm({ id, clientId }: { id?: number; clientId?: number }) {
    return (
        <FormScreen<Record<string, unknown>, VehicleFormProps>
            title={id ? 'Mashinani tahrirlash' : 'Yangi mashina'}
            load={id ? route('vehicles.edit', id) : route('vehicles.create')}
            loadParams={!id && clientId ? { client_id: clientId } : undefined}
            method={id ? 'put' : 'post'}
            url={id ? route('vehicles.update', id) : route('vehicles.store')}
            initial={(p) => ({
                client_id: str(p.vehicle?.client_id ?? clientId ?? p.selectedClientId),
                make: str(p.vehicle?.make),
                model: str(p.vehicle?.model),
                year: str(p.vehicle?.year),
                plate_number: str(p.vehicle?.plate_number),
                vin: str(p.vehicle?.vin),
                avg_daily_km: p.vehicle?.avg_monthly_km ? String(Math.round(p.vehicle.avg_monthly_km / 30)) : '',
            })}
            fields={(p, d) => {
                const extra = !!(p.vehicle?.model || p.vehicle?.year || p.vehicle?.vin);
                return [
                // Mijoz oynasidan ochilganda mijoz tanlangan — maydon yashiriladi.
                { name: 'client_id', label: 'Mijoz', type: 'select', required: true, empty: 'Tanlang', options: p.clients.map((c) => [c.id, c.name]), show: () => !!id || !clientId },
                { name: 'make', label: 'Mashina turi', type: 'select', searchable: true, required: true, empty: 'Tanlang', options: makeOptions(p.carMakeGroups, String(d.make ?? '')) },
                { name: 'plate_number', label: 'Davlat raqami', transform: normalizePlate },
                { name: 'avg_daily_km', label: 'Kuniga ~km', type: 'number' },
                // Ixtiyoriy — faqat avval kiritilgan bo'lsa (tahrirlashda) ko'rinadi.
                ...(extra
                    ? ([
                          { name: 'model', label: 'Model / modifikatsiya', placeholder: '1.5 AT' },
                          { name: 'year', label: 'Yili', type: 'number' },
                          { name: 'vin', label: 'VIN' },
                      ] as const)
                    : []),
                ];
            }}
            payload={(d) => ({
                client_id: Number(d.client_id),
                make: d.make,
                model: d.model || null,
                year: d.year === '' ? null : Number(d.year),
                plate_number: d.plate_number || null,
                vin: d.vin || null,
                avg_daily_km: d.avg_daily_km === '' ? null : Number(d.avg_daily_km),
            })}
        />
    );
}
