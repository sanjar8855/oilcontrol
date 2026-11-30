import { Link } from '@inertiajs/react';
import { Car, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import SearchInput from '@/Components/SearchInput';
import { Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, Tr } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatKm } from '@/lib/format';
import type { Paginated, Vehicle } from '@/types';

export default function VehiclesIndex({ vehicles, filters }: { vehicles: Paginated<Vehicle>; filters: { search: string } }) {
    return (
        <AppLayout title="Avtomobillar">
            <PageHeader
                title="Avtomobillar"
                description="Barcha avtomobillar, oxirgi servis va keyingi servis probegi"
                actions={
                    <LinkButton href={route('vehicles.create')} variant="primary" icon={<Plus className="size-4" />}>
                        Avtomobil qo'shish
                    </LinkButton>
                }
            />

            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <span className="text-xs text-slate-500">Jami: {vehicles.total} ta</span>
                    <SearchInput value={filters.search} placeholder="Raqam, marka, mijoz yoki telefon…" />
                </div>

                {vehicles.data.length === 0 ? (
                    <EmptyState icon={<Car className="size-6" />} title={filters.search ? 'Hech narsa topilmadi' : "Hali avtomobillar yo'q"} />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Davlat raqami</Th>
                                <Th>Avtomobil</Th>
                                <Th>Egasi</Th>
                                <Th>Oxirgi servis</Th>
                                <Th align="right">Keyingi servis</Th>
                                <Th align="right">Amallar</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {vehicles.data.map((vehicle) => {
                                const last = vehicle.latest_service;
                                return (
                                    <Tr key={vehicle.id}>
                                        <Td>
                                            <Link href={route('vehicles.show', vehicle.id)}>
                                                <PlateBadge plate={vehicle.plate_number} />
                                            </Link>
                                        </Td>
                                        <Td>
                                            <div className="font-semibold text-slate-900 dark:text-white">
                                                {vehicle.make} {vehicle.model}
                                            </div>
                                            <div className="text-xs text-slate-500">{vehicle.year ?? '—'}</div>
                                        </Td>
                                        <Td>
                                            {vehicle.client && (
                                                <Link href={route('clients.show', vehicle.client.id)} className="hover:text-amber-600">
                                                    <div className="font-medium">{vehicle.client.name}</div>
                                                    <div className="font-mono text-xs text-slate-500">{vehicle.client.phone}</div>
                                                </Link>
                                            )}
                                        </Td>
                                        <Td className="text-xs whitespace-nowrap">{last ? `${formatDate(last.service_date)} · ${formatKm(last.odometer_reading)}` : '—'}</Td>
                                        <Td align="right" className="font-mono font-bold whitespace-nowrap text-amber-600 dark:text-amber-400">
                                            {last ? formatKm(last.odometer_reading + last.next_service_km) : '—'}
                                        </Td>
                                        <Td align="right">
                                            <div className="flex justify-end gap-1">
                                                <LinkButton href={route('vehicles.show', vehicle.id)} variant="ghost" size="sm" title="Ko'rish" icon={<Eye className="size-4" />} />
                                                <LinkButton href={route('vehicles.edit', vehicle.id)} variant="ghost" size="sm" title="Tahrirlash" icon={<Pencil className="size-4" />} />
                                                <button
                                                    type="button"
                                                    title="O'chirish"
                                                    onClick={() => confirmDelete(route('vehicles.destroy', vehicle.id), `${vehicle.make} ${vehicle.model ?? ''} ni o'chirmoqchimisiz?`)}
                                                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </Td>
                                    </Tr>
                                );
                            })}
                        </tbody>
                    </Table>
                )}
                <Pagination links={vehicles.links} />
            </Card>
        </AppLayout>
    );
}
