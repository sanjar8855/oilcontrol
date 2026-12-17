import { ArrowLeft, CalendarClock, Car, CreditCard, Gift, Loader2, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cx } from '@/Components/ui';
import { formatDate, formatKm, formatMoney, PAYMENT_STATUS_LABELS } from '@/lib/format';
import api, { tg, type GarageClient, type GarageVehicle, type VehicleHistory } from './api';

/** Mijozning Telegram ichidagi "Mening garajim" ilovasi. */
export default function MiniApp() {
    const [state, setState] = useState<{ loading: boolean; error: string | null; clients: GarageClient[] }>({ loading: true, error: null, clients: [] });
    const [openVehicleId, setOpenVehicleId] = useState<number | null>(null);

    useEffect(() => {
        tg?.ready();
        tg?.expand();
        if (tg?.colorScheme === 'dark') document.documentElement.classList.add('dark');

        if (!tg?.initData) {
            setState({ loading: false, error: 'Bu sahifa faqat Telegram bot ichida ochiladi.', clients: [] });
            return;
        }

        api.get<{ clients: GarageClient[] }>('/garage')
            .then(({ data }) => setState({ loading: false, error: null, clients: data.clients }))
            .catch(() => setState({ loading: false, error: "Bog'lanishda xatolik yuz berdi. Qaytadan urinib ko'ring.", clients: [] }));
    }, []);

    // Telegram'ning o'z "orqaga" tugmasi
    useEffect(() => {
        const back = tg?.BackButton;
        if (!back) return;
        const handler = () => setOpenVehicleId(null);
        if (openVehicleId) {
            back.show();
            back.onClick(handler);
        } else {
            back.hide();
        }
        return () => back.offClick(handler);
    }, [openVehicleId]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
            <header className="sticky top-0 z-10 flex items-center gap-2.5 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
                <span className="flex size-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
                    <Car className="size-4" />
                </span>
                <h1 className="text-base font-bold">Mening garajim</h1>
            </header>

            {state.loading ? (
                <div className="flex justify-center py-20 text-slate-400">
                    <Loader2 className="size-6 animate-spin" />
                </div>
            ) : state.error ? (
                <p className="px-6 py-16 text-center text-sm text-slate-500">{state.error}</p>
            ) : openVehicleId ? (
                <VehicleDetail vehicleId={openVehicleId} onBack={() => setOpenVehicleId(null)} />
            ) : (
                <Garage clients={state.clients} onOpen={setOpenVehicleId} />
            )}
        </div>
    );
}

function Garage({ clients, onOpen }: { clients: GarageClient[]; onOpen: (id: number) => void }) {
    const vehicles = clients.flatMap((c) => c.vehicles);
    if (vehicles.length === 0) {
        return (
            <div className="py-16 text-center text-slate-400">
                <Car className="mx-auto size-10" />
                <p className="mt-2 text-sm">Hali avtomobil topilmadi</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 p-4">
            {clients.map((client) => (
                <section key={client.id} className="space-y-3">
                    {client.debt > 0 && (
                        <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                            <CreditCard className="size-4 shrink-0" />
                            <span>
                                <b>{client.workshop_name}</b> — qarz qoldig'i: <b className="font-mono">{formatMoney(client.debt)}</b>
                            </span>
                        </div>
                    )}
                    {(client.cashback_balance > 0 || client.cashback_history.length > 0) && <CashbackCard client={client} />}
                    {client.vehicles.map((vehicle) => (
                        <VehicleCard key={vehicle.id} vehicle={vehicle} workshopName={client.workshop_name} onOpen={() => onOpen(vehicle.id)} />
                    ))}
                    {client.workshop_phone && (
                        <a href={`tel:${client.workshop_phone}`} className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold dark:border-slate-800 dark:bg-slate-900">
                            <Phone className="size-4 text-amber-600" /> {client.workshop_name} ga qo'ng'iroq
                        </a>
                    )}
                </section>
            ))}
        </div>
    );
}

function CashbackCard({ client }: { client: GarageClient }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
                    <Gift className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="text-xs text-emerald-800/70 dark:text-emerald-200/70">{client.workshop_name} · cashback</div>
                    <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-300">{formatMoney(client.cashback_balance)}</div>
                </div>
            </div>
            <p className="mt-2 text-xs text-emerald-800/80 dark:text-emerald-200/80">
                Har bir to'lovdan {client.cashback_percent}% yig'iladi. Keyingi servisda shu summani to'lovdan ayirtirishingiz mumkin.
            </p>
            {client.cashback_history.length > 0 && (
                <>
                    <button type="button" onClick={() => setOpen((v) => !v)} className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        {open ? 'Tarixni yopish' : "Tarixni ko'rish"}
                    </button>
                    {open && (
                        <ul className="mt-2 divide-y divide-emerald-200/60 text-sm dark:divide-emerald-500/20">
                            {client.cashback_history.map((t) => (
                                <li key={t.id} className="flex justify-between py-1.5">
                                    <span className="text-slate-600 dark:text-slate-300">
                                        {formatDate(t.date)} · {t.type === 'earn' ? "yig'ildi" : 'ishlatildi'}
                                    </span>
                                    <span className={cx('font-mono font-semibold', t.amount > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500')}>
                                        {t.amount > 0 ? '+' : '−'}
                                        {formatMoney(Math.abs(t.amount))}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}
        </div>
    );
}

function dueBadge(days: number | null) {
    if (days === null) return null;
    if (days < 0) return { text: `${Math.abs(days)} kun kechikdi`, tone: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300' };
    if (days <= 7) return { text: `${days} kundan so'ng`, tone: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' };
    return { text: `${days} kundan so'ng`, tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' };
}

function VehicleCard({ vehicle, workshopName, onOpen }: { vehicle: GarageVehicle; workshopName: string | null; onOpen: () => void }) {
    const due = dueBadge(vehicle.days_remaining);
    return (
        <button type="button" onClick={onOpen} className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs active:bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-2">
                <div>
                    <div className="font-semibold">
                        {vehicle.make} {vehicle.model}
                    </div>
                    <div className="mt-0.5 font-mono text-sm text-slate-500">{vehicle.plate_number ?? "Nomer yo'q"}</div>
                </div>
                {workshopName && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{workshopName}</span>}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                    <div className="text-xs text-slate-400">Oxirgi servis</div>
                    <div className="font-mono font-medium">{vehicle.last_service_km !== null ? formatKm(vehicle.last_service_km) : '—'}</div>
                </div>
                <div>
                    <div className="text-xs text-slate-400">Keyingi servis</div>
                    <div className="font-mono font-bold text-amber-600">{vehicle.next_service_km !== null ? formatKm(vehicle.next_service_km) : '—'}</div>
                </div>
            </div>
            {due && (
                <span className={cx('mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', due.tone)}>
                    <CalendarClock className="size-3.5" /> {due.text}
                </span>
            )}
        </button>
    );
}

const STATUS_TONE = { paid: 'bg-emerald-100 text-emerald-700', partial: 'bg-amber-100 text-amber-800', unpaid: 'bg-red-100 text-red-700' } as const;

function VehicleDetail({ vehicleId, onBack }: { vehicleId: number; onBack: () => void }) {
    const [data, setData] = useState<VehicleHistory | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        api.get<VehicleHistory>(`/vehicles/${vehicleId}`)
            .then(({ data }) => setData(data))
            .catch(() => setError("Ma'lumotni yuklab bo'lmadi"));
    }, [vehicleId]);

    return (
        <div className="p-4">
            <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-amber-600">
                <ArrowLeft className="size-4" /> Garajga qaytish
            </button>
            {error ? (
                <p className="py-16 text-center text-sm text-red-500">{error}</p>
            ) : !data ? (
                <div className="flex justify-center py-16 text-slate-400">
                    <Loader2 className="size-6 animate-spin" />
                </div>
            ) : (
                <>
                    <h2 className="text-lg font-bold">
                        {data.vehicle.make} {data.vehicle.model}
                    </h2>
                    <p className="text-sm text-slate-500">
                        <span className="font-mono">{data.vehicle.plate_number}</span> · {data.workshop_name}
                    </p>
                    <h3 className="mt-6 mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">Kvitansiyalar</h3>
                    <div className="space-y-3">
                        {data.history.length === 0 && <p className="py-8 text-center text-sm text-slate-400">Servis tarixi yo'q</p>}
                        {data.history.map((log) => (
                            <div key={log.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex items-center justify-between">
                                    <span className="font-semibold">{formatDate(log.service_date)}</span>
                                    <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-semibold', STATUS_TONE[log.payment_status])}>{PAYMENT_STATUS_LABELS[log.payment_status]}</span>
                                </div>
                                <p className="mt-1 text-sm text-slate-500">{log.service_type}</p>
                                <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                                    <div>
                                        <div className="text-xs text-slate-400">Probeg</div>
                                        <div className="font-mono">{formatKm(log.odometer_reading)}</div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-slate-400">Keyingi servis</div>
                                        <div className="font-mono font-bold text-amber-600">{log.next_service_km !== null ? formatKm(log.next_service_km) : '—'}</div>
                                    </div>
                                </div>
                                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-sm dark:border-slate-800">
                                    <span className="text-slate-500">Jami: {formatMoney(log.total_amount)}</span>
                                    {log.remaining_amount > 0 && <span className="font-semibold text-red-600">Qarz: {formatMoney(log.remaining_amount)}</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
