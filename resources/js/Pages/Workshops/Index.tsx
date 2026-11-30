import { Link, router } from '@inertiajs/react';
import { Building2, Eye, LogIn, Pencil, Plus, Trash2 } from 'lucide-react';
import SearchInput from '@/Components/SearchInput';
import { Badge, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, Select, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, PLAN_LABELS } from '@/lib/format';
import type { Paginated, Workshop } from '@/types';

type Row = Workshop & { branches_count: number; clients_count: number; products_count: number };

interface Props {
    workshops: Paginated<Row>;
    filters: { search?: string; subscription_plan?: string; is_active?: string };
    activeWorkshopId: number | null;
    [key: string]: unknown;
}

export default function WorkshopsIndex({ workshops, filters, activeWorkshopId }: Props) {
    const apply = (patch: Props['filters']) =>
        router.get(route('workshops.index'), Object.fromEntries(Object.entries({ ...filters, ...patch }).filter(([, v]) => v !== '' && v !== undefined)), { preserveState: true, replace: true });

    return (
        <AppLayout title="Kompaniyalar">
            <PageHeader
                title="Kompaniyalar (ustaxonalar)"
                description="Platformadagi barcha mijoz-ustaxonalar, tariflar va obuna holati"
                actions={
                    <LinkButton href={route('workshops.create')} variant="primary" icon={<Plus className="size-4" />}>
                        Yangi kompaniya
                    </LinkButton>
                }
            />

            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <SearchInput value={filters.search} placeholder="Nomi yoki telefon…" />
                    <Select value={filters.subscription_plan ?? ''} onChange={(e) => apply({ subscription_plan: e.target.value })} className="h-9 w-auto">
                        <option value="">Barcha tariflar</option>
                        {['trial', 'start', 'pro', 'maxsus'].map((p) => (
                            <option key={p} value={p}>
                                {PLAN_LABELS[p]}
                            </option>
                        ))}
                    </Select>
                    <Select value={filters.is_active ?? ''} onChange={(e) => apply({ is_active: e.target.value })} className="h-9 w-auto">
                        <option value="">Barchasi</option>
                        <option value="1">Faol</option>
                        <option value="0">Nofaol</option>
                    </Select>
                    <span className="ml-auto text-xs text-slate-500">Jami: {workshops.total}</span>
                </div>
                {workshops.data.length === 0 ? (
                    <EmptyState icon={<Building2 className="size-6" />} title="Kompaniyalar topilmadi" />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Kompaniya</Th>
                                <Th>Egasi</Th>
                                <Th>Tarif</Th>
                                <Th>Obuna tugashi</Th>
                                <Th align="right">Mijoz / mahsulot</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {workshops.data.map((w) => (
                                <Tr key={w.id}>
                                    <Td>
                                        <Link href={route('workshops.show', w.id)} className="font-semibold hover:text-amber-600">
                                            {w.name}
                                        </Link>
                                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                            {w.branches_count} filial
                                            {!w.is_active && <Badge tone="red">Nofaol</Badge>}
                                            {activeWorkshopId === w.id && <Badge tone="violet">Tanlangan</Badge>}
                                        </div>
                                    </Td>
                                    <Td>
                                        <div className="text-sm">{w.owner_name ?? w.user?.name ?? '—'}</div>
                                        <div className="font-mono text-xs text-slate-500">{w.phone}</div>
                                    </Td>
                                    <Td>
                                        <Badge tone="violet">{PLAN_LABELS[w.subscription_plan] ?? w.subscription_plan}</Badge>
                                    </Td>
                                    <Td className="text-xs">{formatDate(w.subscription_expires_at ?? w.trial_ends_at)}</Td>
                                    <Td align="right" className="font-mono text-xs">
                                        {w.clients_count} / {w.products_count}
                                    </Td>
                                    <Td align="right">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                type="button"
                                                onClick={() => router.post(route('workshops.switch', w.id))}
                                                className="rounded-lg p-2 text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-500/10"
                                                title="Shu kompaniya nomidan ishlash"
                                            >
                                                <LogIn className="size-4" />
                                            </button>
                                            <LinkButton href={route('workshops.show', w.id)} variant="ghost" size="sm" icon={<Eye className="size-4" />} title="Ko'rish" />
                                            <LinkButton href={route('workshops.edit', w.id)} variant="ghost" size="sm" icon={<Pencil className="size-4" />} title="Tahrirlash" />
                                            <button
                                                type="button"
                                                onClick={() => confirmDelete(route('workshops.destroy', w.id), `"${w.name}" kompaniyasini va uning BARCHA ma'lumotlarini o'chirmoqchimisiz?`)}
                                                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                                title="O'chirish"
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
                <Pagination links={workshops.links} />
            </Card>
        </AppLayout>
    );
}
