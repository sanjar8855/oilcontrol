import { Car, Plus, UserPlus, Wrench } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatKm, formatMoney, num } from '@/lib/format';
import type { ServiceLog, Vehicle } from '@/types';
import { usePaged } from '../../lib/hooks';
import { json } from '../../lib/http';
import { useNav } from '../../lib/nav';
import { useSession } from '../../lib/session';
import { Badge, Button, Empty, Gate, LoadMore, Row, Screen, SearchBar, Section } from '../../ui';
import { statusBadge, vehicleTitle } from '../common';

/** Asosiy ekran: yangi servis, mashina qidirish, so'nggi servislar. */
export default function ServiceHome() {
    const nav = useNav();
    const { session } = useSession();
    const list = usePaged<ServiceLog, { serviceLogs: { data: ServiceLog[]; current_page: number; last_page: number; total: number } }>(
        route('service-logs.index'),
        {},
        (p) => p.serviceLogs,
    );
    const [query, setQuery] = useState('');
    const [found, setFound] = useState<Vehicle[] | null>(null);

    const search = (q: string) => {
        setQuery(q);
        if (q.trim().length < 2) return setFound(null);
        json<{ vehicles: Vehicle[] }>(route('vehicles.search'), { query: q })
            .then((r) => setFound(r.vehicles))
            .catch(() => setFound([]));
    };

    return (
        <Screen title={session.workshop?.name ?? 'Xizmat'} subtitle={session.branch?.name ?? session.user.name}>
            {session.subscription && !session.subscription.active && (
                <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
                    Obuna muddati tugagan — faqat ko'rish rejimi. To'lov uchun saytga kiring.
                </p>
            )}
            <Button icon={<Plus className="size-5" />} onClick={() => nav.push('newService')}>
                Yangi servis
            </Button>

            <SearchBar value={query} onChange={search} placeholder="Davlat raqami yoki telefon…" />
            {found && (
                <Section title="Topilgan mashinalar">
                    {found.length === 0 && (
                        <div className="space-y-3 p-4">
                            <p className="text-sm text-slate-500">«{query.trim()}» bo'yicha hech narsa topilmadi</p>
                            <Button icon={<UserPlus className="size-5" />} onClick={() => nav.push('quickClient', { prefill: query.trim() })}>
                                Yangi mijoz qo'shish
                            </Button>
                        </div>
                    )}
                    {found.map((v) => (
                        <Row
                            key={v.id}
                            icon={<Car className="size-4" />}
                            title={vehicleTitle(v)}
                            subtitle={`${v.client?.name ?? ''} · ${v.client?.phone ?? ''}`}
                            onClick={() => nav.push('vehicleShow', { id: v.id })}
                        />
                    ))}
                </Section>
            )}

            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty icon={<Wrench className="size-6" />} text="Hali servis yozilmagan" />
                    ) : (
                        <Section title="So'nggi servislar">
                            {list.items.map((s) => (
                                <ServiceRow key={s.id} s={s} onClick={() => nav.push('serviceShow', { id: s.id })} />
                            ))}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function ServiceRow({ s, onClick }: { s: ServiceLog; onClick: () => void }) {
    return (
        <Row
            title={s.vehicle ? vehicleTitle(s.vehicle) : s.service_type}
            subtitle={
                s.vehicle
                    ? `${formatDate(s.service_date)} · ${s.service_type}${s.vehicle.client ? ` · ${s.vehicle.client.name}` : ''}`
                    : `${formatDate(s.service_date)} · ${formatKm(s.odometer_reading)}`
            }
            right={formatMoney(s.total_amount)}
            rightSub={num(s.remaining_amount) > 0 ? <Badge tone="red">qarz {formatMoney(s.remaining_amount)}</Badge> : statusBadge(s.payment_status)}
            onClick={onClick}
        />
    );
}
