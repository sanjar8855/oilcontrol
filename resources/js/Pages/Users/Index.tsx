import { Link } from '@inertiajs/react';
import { Eye, Pencil, Trash2, UserPlus, Users } from 'lucide-react';
import { Badge, Card, confirmDelete, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, Tr } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { EMPLOYMENT_LABELS, formatMoney, initials, ROLE_LABELS } from '@/lib/format';
import type { Paginated, User } from '@/types';

const ROLE_TONE = { superadmin: 'violet', director: 'amber', manager: 'sky', employee: 'slate' } as const;

export default function UsersIndex({ users }: { users: Paginated<User> }) {
    return (
        <AppLayout title="Xodimlar">
            <PageHeader
                title="Xodimlar"
                description="Tizim foydalanuvchilari, rollar va oylik maoshlar"
                actions={
                    <LinkButton href={route('users.create')} variant="primary" icon={<UserPlus className="size-4" />}>
                        Yangi xodim
                    </LinkButton>
                }
            />
            <Card className="overflow-hidden">
                {users.data.length === 0 ? (
                    <EmptyState icon={<Users className="size-6" />} title="Xodimlar yo'q" />
                ) : (
                    <Table>
                        <thead>
                            <tr>
                                <Th>Xodim</Th>
                                <Th>Telefon</Th>
                                <Th>Lavozim</Th>
                                <Th>Rol</Th>
                                <Th align="right">Oklad</Th>
                                <Th>Holat</Th>
                                <Th align="right" />
                            </tr>
                        </thead>
                        <tbody>
                            {users.data.map((user) => {
                                const [statusLabel, statusTone] = EMPLOYMENT_LABELS[user.employment_status ?? 'active'] ?? ['—', 'slate'];
                                return (
                                    <Tr key={user.id}>
                                        <Td>
                                            <Link href={route('users.show', user.id)} className="flex items-center gap-3">
                                                <span className="flex size-9 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white dark:bg-slate-700">{initials(user.name)}</span>
                                                <span>
                                                    <span className="block font-semibold hover:text-amber-600">{user.name}</span>
                                                    <span className="block text-xs text-slate-500">{user.branch?.name ?? 'Barcha filiallar'}</span>
                                                </span>
                                            </Link>
                                        </Td>
                                        <Td className="font-mono text-xs">{user.phone ?? '—'}</Td>
                                        <Td className="text-xs">{user.position ?? '—'}</Td>
                                        <Td>
                                            <Badge tone={ROLE_TONE[user.role ?? 'employee'] ?? 'slate'}>{ROLE_LABELS[user.role ?? ''] ?? user.role}</Badge>
                                        </Td>
                                        <Td align="right" className="font-mono text-xs">
                                            {user.salary ? formatMoney(user.salary) : '—'}
                                        </Td>
                                        <Td>
                                            <Badge tone={statusTone}>{statusLabel}</Badge>
                                        </Td>
                                        <Td align="right">
                                            <div className="flex justify-end gap-1">
                                                <LinkButton href={route('users.show', user.id)} variant="ghost" size="sm" icon={<Eye className="size-4" />} title="Ko'rish" />
                                                <LinkButton href={route('users.edit', user.id)} variant="ghost" size="sm" icon={<Pencil className="size-4" />} title="Tahrirlash" />
                                                <button
                                                    type="button"
                                                    title="O'chirish"
                                                    onClick={() => confirmDelete(route('users.destroy', user.id), `${user.name} xodimni o'chirmoqchimisiz?`)}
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
                <Pagination links={users.links} />
            </Card>
        </AppLayout>
    );
}
