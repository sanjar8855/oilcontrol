import { Link } from '@inertiajs/react';
import axios from 'axios';
import { AlertCircle, ArrowRight, Car, Gauge, History, Loader2, Phone, Plus, Search, ShoppingCart, User, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Badge, Button, LinkButton } from '@/Components/ui';
import { formatDate, formatKm, formatMoney, num } from '@/lib/format';
import type { Vehicle } from '@/types';

/**
 * Bosh sahifadagi tezkor qidiruv: davlat raqami yoki telefon bo'yicha (server: vehicles.search).
 * Topilsa — oxirgi servis, keyingi servis probegi va tezkor "Savdo" tugmasi;
 * topilmasa — shu raqam bilan yangi mijoz qo'shish taklifi.
 */
export default function VehicleSearchHero({ onAddWithPlate }: { onAddWithPlate: (plate: string) => void }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Vehicle[] | null>(null);
    const [selected, setSelected] = useState<Vehicle | null>(null);
    const [loading, setLoading] = useState(false);
    const requestId = useRef(0);

    useEffect(() => {
        const term = query.trim();
        setSelected(null);

        if (term.length < 2) {
            setResults(null);
            return;
        }

        const id = ++requestId.current;
        setLoading(true);
        const timer = window.setTimeout(async () => {
            try {
                const { data } = await axios.get<{ vehicles: Vehicle[] }>(route('vehicles.search'), { params: { query: term } });
                if (id === requestId.current) setResults(data.vehicles);
            } catch {
                if (id === requestId.current) setResults([]);
            } finally {
                if (id === requestId.current) setLoading(false);
            }
        }, 250);

        return () => window.clearTimeout(timer);
    }, [query]);

    const active = selected ?? (results && results.length === 1 ? results[0] : null);
    const last = active?.latest_service ?? null;
    const nextKm = last ? last.odometer_reading + last.next_service_km : null;

    return (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    <Car className="size-5 text-amber-500" />
                    Tezkor avtomobil va mijoz qidiruvi
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Ustaxonaga kirgan mashinaning davlat raqami yoki mijoz telefonini kiriting — servis tarixi va nasiya holati darhol chiqadi.
                </p>
            </div>

            <div className="relative">
                <Search className="pointer-events-none absolute top-3.5 left-4 size-5 text-slate-400" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Davlat raqami (01 A 777 AA, 777) yoki telefon (9012)…"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3.5 pr-12 pl-12 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 focus:outline-none md:text-base dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <div className="absolute top-3 right-4 flex items-center">
                    {loading ? (
                        <Loader2 className="size-5 animate-spin text-slate-400" />
                    ) : (
                        query && (
                            <button type="button" onClick={() => setQuery('')} className="rounded-md p-1 text-slate-400 hover:text-slate-700" aria-label="Tozalash">
                                <X className="size-4" />
                            </button>
                        )
                    )}
                </div>
            </div>

            {results && results.length > 1 && !selected && (
                <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500">Topilgan avtomobillar ({results.length} ta). Keraklisini tanlang:</div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {results.map((vehicle) => (
                            <button
                                key={vehicle.id}
                                type="button"
                                onClick={() => setSelected(vehicle)}
                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-amber-500 dark:border-slate-800 dark:bg-slate-950"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <PlateBadge plate={vehicle.plate_number} />
                                        <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                            {vehicle.make} {vehicle.model}
                                        </span>
                                    </div>
                                    <div className="mt-1 truncate text-[11px] text-slate-500">
                                        {vehicle.client?.name} · {vehicle.client?.phone}
                                    </div>
                                </div>
                                <ArrowRight className="size-4 shrink-0 text-slate-400" />
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {results && results.length === 0 && !loading && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
                    <div className="flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-300">
                        <AlertCircle className="size-4 shrink-0 text-amber-600" />
                        <span>
                            <strong>«{query}»</strong> bazada topilmadi. Yangi mijoz sifatida qo'shasizmi?
                        </span>
                    </div>
                    <Button size="sm" icon={<Plus className="size-3.5" />} onClick={() => onAddWithPlate(query.trim())}>
                        Shu raqam bilan qo'shish
                    </Button>
                </div>
            )}

            {active && (
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:p-5 dark:border-slate-800 dark:bg-slate-950">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="shrink-0 rounded-xl bg-amber-500/10 p-3 text-amber-600 dark:text-amber-400">
                                <Car className="size-6" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <PlateBadge plate={active.plate_number} large />
                                    <span className="text-base font-bold text-slate-900 dark:text-white">
                                        {active.make} {active.model} {active.year ? `(${active.year})` : ''}
                                    </span>
                                </div>
                                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                                    <span className="flex items-center gap-1.5">
                                        <User className="size-3.5" /> {active.client?.name}
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Phone className="size-3.5" /> {active.client?.phone}
                                    </span>
                                    {active.client?.telegram_id ? <Badge tone="sky">Telegram ulangan</Badge> : <Badge>Telegram ulanmagan</Badge>}
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <LinkButton href={route('vehicles.show', active.id)} size="sm" icon={<History className="size-3.5" />}>
                                Tarix
                            </LinkButton>
                            <LinkButton href={route('vehicles.show', { vehicle: active.id, sale: 1 })} variant="primary" size="sm" icon={<ShoppingCart className="size-3.5" />}>
                                Savdo qilish
                            </LinkButton>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                        <MiniStat label="Oxirgi servis" value={last ? formatDate(last.service_date) : 'Hali yo\'q'} />
                        <MiniStat label="Oxirgi probeg" value={last ? formatKm(last.odometer_reading) : '—'} icon={<Gauge className="size-3.5" />} />
                        <MiniStat label="Keyingi servis" value={nextKm ? formatKm(nextKm) : '—'} accent />
                        <MiniStat
                            label="Oxirgi chek"
                            value={last ? formatMoney(last.total_amount) : '—'}
                            hint={last && num(last.remaining_amount) > 0 ? `Qarz: ${formatMoney(last.remaining_amount)}` : undefined}
                        />
                    </div>
                </div>
            )}

            {!query && (
                <p className="text-[11px] text-slate-400">
                    Maslahat: raqamning bir qismini yozish kifoya — masalan <span className="font-mono">777</span>. Ro'yxatni ko'rish uchun{' '}
                    <Link href={route('vehicles.index')} className="font-semibold text-amber-600 hover:underline">
                        barcha avtomobillar
                    </Link>
                    .
                </p>
            )}
        </div>
    );
}

export function PlateBadge({ plate, large }: { plate: string | null; large?: boolean }) {
    return (
        <span
            className={
                large
                    ? 'rounded-lg border border-slate-300 whitespace-nowrap bg-white px-3 py-1 font-mono text-base font-bold tracking-wide text-slate-950 md:text-lg dark:border-slate-700 dark:bg-slate-900 dark:text-white'
                    : 'rounded border border-slate-300 whitespace-nowrap bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white'
            }
        >
            {plate || 'Raqamsiz'}
        </span>
    );
}

function MiniStat({ label, value, hint, accent, icon }: { label: string; value: string; hint?: string; accent?: boolean; icon?: ReactNode }) {
    return (
        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
                {icon}
                {label}
            </div>
            <div className={accent ? 'mt-0.5 font-mono text-sm font-bold text-amber-600 dark:text-amber-400' : 'mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white'}>
                {value}
            </div>
            {hint && <div className="mt-0.5 text-[11px] font-semibold text-red-600">{hint}</div>}
        </div>
    );
}
