import { Building2, MapPin, Package, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react';
import { Badge, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Branch, Paginated } from '@/types';

type BranchRow = Branch & { users_count: number; clients_count: number; products_count: number };

export default function BranchesIndex({ branches }: { branches: Paginated<BranchRow> }) {
    return (
        <AppLayout title="Filiallar">
            <PageHeader
                title="Filiallar"
                description="Har bir filialning o'z ombori, mijozlari va xodimlari bor"
                actions={
                    <LinkButton href={route('branches.create')} variant="primary" icon={<Plus className="size-4" />}>
                        Yangi filial
                    </LinkButton>
                }
            />

            {branches.data.length === 0 ? (
                <Card>
                    <EmptyState icon={<Building2 className="size-6" />} title="Filiallar yo'q" />
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {branches.data.map((branch) => (
                        <Card key={branch.id} padded className="flex flex-col gap-4">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-slate-900 dark:text-white">{branch.name}</h3>
                                        {branch.code && <Badge className="font-mono">{branch.code}</Badge>}
                                    </div>
                                    <div className="mt-1 space-y-0.5 text-xs text-slate-500">
                                        {branch.address && (
                                            <div className="flex items-center gap-1.5">
                                                <MapPin className="size-3.5" /> {branch.address}
                                            </div>
                                        )}
                                        {branch.phone && (
                                            <div className="flex items-center gap-1.5 font-mono">
                                                <Phone className="size-3.5" /> {branch.phone}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {branch.is_active ? <Badge tone="emerald">Faol</Badge> : <Badge>Nofaol</Badge>}
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                {(
                                    [
                                        [Users, branch.users_count, 'xodim'],
                                        [Users, branch.clients_count, 'mijoz'],
                                        [Package, branch.products_count, 'mahsulot'],
                                    ] as const
                                ).map(([Icon, count, label]) => (
                                    <div key={label} className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                                        <Icon className="mx-auto size-4 text-slate-400" />
                                        <div className="mt-1 font-mono text-base font-bold">{count}</div>
                                        <div className="text-slate-500">{label}</div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-auto flex justify-end gap-2">
                                <LinkButton href={route('branches.edit', branch.id)} size="sm" icon={<Pencil className="size-3.5" />}>
                                    Tahrirlash
                                </LinkButton>
                                <button
                                    type="button"
                                    onClick={() => confirmDelete(route('branches.destroy', branch.id), `${branch.name} filialini o'chirmoqchimisiz?`)}
                                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                                    title="O'chirish"
                                >
                                    <Trash2 className="size-4" />
                                </button>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
            <Pagination links={branches.links} />
        </AppLayout>
    );
}
