import { Link } from '@inertiajs/react';
import { ClipboardCheck, Eye, FileSpreadsheet, FileText, Plus } from 'lucide-react';
import { Badge, Card, EmptyState, LinkButton, PageHeader, Pagination, ProgressBar, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDateTime } from '@/lib/format';
import type { Branch, Paginated, User } from '@/types';

interface InventoryRow {
    id: number;
    status: 'draft' | 'completed';
    started_at: string;
    completed_at: string | null;
    branch: Branch | null;
    user: User | null;
    items_count: number;
    counted_items_count: number;
}

export default function InventoriesIndex({ inventories }: { inventories: Paginated<InventoryRow> }) {
    return (
        <AppLayout title="Inventarizatsiya">
            <PageHeader
                title="Inventarizatsiya (ombor sanog'i)"
                description="Haqiqiy qoldiqni sanab, tizimdagi qoldiq bilan solishtirish"
                actions={
                    <>
                        <a href={route('inventories.export.excel')} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                            <FileSpreadsheet className="size-4 text-emerald-600" /> Excel
                        </a>
                        <a href={route('inventories.export.pdf')} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                            <FileText className="size-4 text-red-600" /> PDF
                        </a>
                        <LinkButton href={route('inventories.create')} variant="primary" icon={<Plus className="size-4" />}>
                            Yangi sanoq
                        </LinkButton>
                    </>
                }
            />

            <Card className="overflow-hidden">
                {inventories.data.length === 0 ? (
                    <EmptyState
                        icon={<ClipboardCheck className="size-6" />}
                        title="Hali inventarizatsiya o'tkazilmagan"
                        action={
                            <LinkButton href={route('inventories.create')} variant="primary">
                                Boshlash
                            </LinkButton>
                        }
                    />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Boshlangan</Th>
                                <Th>Filial</Th>
                                <Th>Xodim</Th>
                                <Th>Sanaldi</Th>
                                <Th>Holat</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {inventories.data.map((inventory) => {
                                const percent = inventory.items_count ? Math.round((inventory.counted_items_count / inventory.items_count) * 100) : 0;
                                return (
                                    <Tr key={inventory.id}>
                                        <Td className="whitespace-nowrap">
                                            <Link href={route('inventories.show', inventory.id)} className="font-semibold hover:text-amber-600">
                                                {formatDateTime(inventory.started_at)}
                                            </Link>
                                        </Td>
                                        <Td>{inventory.branch?.name ?? 'Barcha filiallar'}</Td>
                                        <Td>{inventory.user?.name ?? '—'}</Td>
                                        <Td className="w-48">
                                            <div className="mb-1 font-mono text-xs">
                                                {inventory.counted_items_count} / {inventory.items_count}
                                            </div>
                                            <ProgressBar value={percent} tone={percent === 100 ? 'emerald' : 'amber'} />
                                        </Td>
                                        <Td>{inventory.status === 'completed' ? <Badge tone="emerald">Yakunlangan</Badge> : <Badge tone="amber">Qoralama</Badge>}</Td>
                                        <Td align="right">
                                            <LinkButton href={route('inventories.show', inventory.id)} variant="ghost" size="sm" icon={<Eye className="size-4" />} title="Ochish" />
                                        </Td>
                                    </Tr>
                                );
                            })}
                        </tbody>
                    </Table>
                )}
                <Pagination links={inventories.links} />
            </Card>
        </AppLayout>
    );
}
