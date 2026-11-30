import { Link } from '@inertiajs/react';
import { Eye, Pencil, Plus, Send, Trash2, Users } from 'lucide-react';
import SearchInput from '@/Components/SearchInput';
import { Badge, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, ProgressBar, Table, Td, Th, Tr } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, num } from '@/lib/format';
import type { Client, Num, Paginated } from '@/types';

type ClientRow = Client & { debt_total: Num | null };

interface Props {
    clients: Paginated<ClientRow>;
    filters: { search: string };
    telegramStats: { total: number; linked: number; percent: number };
    [key: string]: unknown;
}

export default function ClientsIndex({ clients, filters, telegramStats }: Props) {
    return (
        <AppLayout title="Mijozlar">
            <PageHeader
                title="Mijozlar"
                description="Mijozlar bazasi, ularning avtomobillari va nasiya holati"
                actions={
                    <LinkButton href={route('clients.create')} variant="primary" icon={<Plus className="size-4" />}>
                        Yangi mijoz
                    </LinkButton>
                }
            />

            {telegramStats.total > 0 && (
                <Card className="flex flex-wrap items-center gap-4 p-4">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15">
                        <Send className="size-5" />
                    </div>
                    <div className="min-w-48 flex-1">
                        <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold">Telegram botga ulangan mijozlar</span>
                            <span className="font-mono font-bold">
                                {telegramStats.linked}/{telegramStats.total} ({telegramStats.percent}%)
                            </span>
                        </div>
                        <div className="mt-2">
                            <ProgressBar value={telegramStats.percent} tone={telegramStats.percent >= 50 ? 'emerald' : 'sky'} />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">Ulangan mijozlarga servis eslatmasi va elektron chek avtomatik yuboriladi.</p>
                    </div>
                </Card>
            )}

            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <span className="text-xs text-slate-500">Jami: {clients.total} ta</span>
                    <SearchInput value={filters.search} placeholder="Ism, telefon yoki davlat raqami…" />
                </div>

                {clients.data.length === 0 ? (
                    <EmptyState
                        icon={<Users className="size-6" />}
                        title={filters.search ? 'Hech narsa topilmadi' : "Hali mijozlar yo'q"}
                        description={filters.search ? undefined : "Birinchi mijozingizni qo'shishdan boshlang"}
                        action={
                            !filters.search && (
                                <LinkButton href={route('clients.create')} variant="primary" icon={<Plus className="size-4" />}>
                                    Mijoz qo'shish
                                </LinkButton>
                            )
                        }
                    />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Mijoz</Th>
                                <Th>Avtomobillar</Th>
                                <Th>Telegram</Th>
                                <Th align="right">Nasiya</Th>
                                <Th>Qo'shilgan</Th>
                                <Th align="right">Amallar</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {clients.data.map((client) => (
                                <Tr key={client.id}>
                                    <Td>
                                        <Link href={route('clients.show', client.id)} className="font-semibold text-slate-900 hover:text-amber-600 dark:text-white">
                                            {client.name}
                                        </Link>
                                        <div className="font-mono text-xs text-slate-500">{client.phone}</div>
                                    </Td>
                                    <Td>
                                        <div className="flex flex-wrap gap-1.5">
                                            {(client.vehicles ?? []).slice(0, 3).map((vehicle) => (
                                                <Link key={vehicle.id} href={route('vehicles.show', vehicle.id)} title={`${vehicle.make} ${vehicle.model ?? ''}`}>
                                                    <PlateBadge plate={vehicle.plate_number} />
                                                </Link>
                                            ))}
                                            {(client.vehicles_count ?? 0) > 3 && <Badge>+{(client.vehicles_count ?? 0) - 3}</Badge>}
                                            {(client.vehicles_count ?? 0) === 0 && <span className="text-xs text-slate-400">—</span>}
                                        </div>
                                    </Td>
                                    <Td>{client.telegram_id ? <Badge tone="sky">Ulangan</Badge> : <Badge>Yo'q</Badge>}</Td>
                                    <Td align="right" className="font-mono whitespace-nowrap">
                                        {num(client.debt_total) > 0 ? <span className="font-bold text-red-600">{formatMoney(client.debt_total)}</span> : <span className="text-slate-400">—</span>}
                                    </Td>
                                    <Td className="text-xs whitespace-nowrap">{formatDate(client.created_at)}</Td>
                                    <Td align="right">
                                        <div className="flex justify-end gap-1">
                                            <LinkButton href={route('clients.show', client.id)} variant="ghost" size="sm" title="Ko'rish" icon={<Eye className="size-4" />} />
                                            <LinkButton href={route('clients.edit', client.id)} variant="ghost" size="sm" title="Tahrirlash" icon={<Pencil className="size-4" />} />
                                            <button
                                                type="button"
                                                title="O'chirish"
                                                onClick={() => confirmDelete(route('clients.destroy', client.id), `${client.name} mijozni o'chirmoqchimisiz? Uning avtomobillari va servis tarixi ham o'chadi.`)}
                                                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                    </Td>
                                </Tr>
                            ))}
                        </tbody>
                    </Table>
                )}
                <Pagination links={clients.links} />
            </Card>
        </AppLayout>
    );
}
