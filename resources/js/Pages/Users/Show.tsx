import { HandCoins, Pencil } from 'lucide-react';
import { Badge, Card, CardHeader, DescriptionList, EmptyState, LinkButton, PageHeader, StatCard, Table, Td, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { EMPLOYMENT_LABELS, formatDate, formatMoney, initials, num, ROLE_LABELS } from '@/lib/format';
import { useCan } from '@/lib/permissions';
import type { Salary, User } from '@/types';

export default function UsersShow({ user }: { user: User & { salaries?: Salary[] } }) {
    const can = useCan();
    const salaries = user.salaries ?? [];
    const paid = salaries.reduce((sum, s) => sum + num(s.amount) + num(s.bonus) - num(s.deduction), 0);
    const [statusLabel, statusTone] = EMPLOYMENT_LABELS[user.employment_status ?? 'active'] ?? ['—', 'emerald'];

    return (
        <AppLayout title={user.name}>
            <PageHeader
                title={
                    <span className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white dark:bg-slate-700">{initials(user.name)}</span>
                        {user.name}
                    </span>
                }
                description={user.position ?? undefined}
                back={route('users.index')}
                actions={
                    <>
                        {can('salaries.manage') && user.salary && (
                            <LinkButton href={route('salaries.create', { user_id: user.id })} icon={<HandCoins className="size-4" />}>
                                Maosh to'lash
                            </LinkButton>
                        )}
                        <LinkButton href={route('users.edit', user.id)} variant="primary" icon={<Pencil className="size-4" />}>
                            Tahrirlash
                        </LinkButton>
                    </>
                }
            />

            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Oylik oklad" value={user.salary ? formatMoney(user.salary) : '—'} />
                <StatCard label="Oxirgi 10 ta to'lov jami" value={formatMoney(paid)} tone="emerald" />
                <StatCard label="Ishga qabul" value={formatDate(user.hire_date)} />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader title="Ma'lumotlar" />
                    <div className="px-5 py-2">
                        <DescriptionList
                            items={[
                                ['Rol', <Badge tone="amber">{ROLE_LABELS[user.role ?? ''] ?? user.role}</Badge>],
                                ['Holat', <Badge tone={statusTone}>{statusLabel}</Badge>],
                                ['Filial', user.branch?.name ?? 'Barcha filiallar'],
                                ['Telefon', <span className="font-mono">{user.phone ?? '—'}</span>],
                                ["Qo'shimcha", <span className="font-mono">{user.phone_secondary ?? '—'}</span>],
                                ['Manzil', user.address ?? '—'],
                                ['Telegram', user.telegram_chat_id ? <Badge tone="sky">Ulangan</Badge> : <Badge>Ulanmagan</Badge>],
                            ]}
                        />
                    </div>
                </Card>

                <Card className="overflow-hidden lg:col-span-2">
                    <CardHeader title="Maosh to'lovlari" />
                    {salaries.length === 0 ? (
                        <EmptyState title="To'lovlar yo'q" />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Oy</Th>
                                    <Th align="right">Oklad</Th>
                                    <Th align="right">Bonus</Th>
                                    <Th align="right">Ushlab qolish</Th>
                                    <Th align="right">Jami</Th>
                                    <Th>Sana</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {salaries.map((salary) => (
                                    <tr key={salary.id}>
                                        <Td className="font-mono">{salary.month}</Td>
                                        <Td align="right" className="font-mono">
                                            {formatMoney(salary.amount)}
                                        </Td>
                                        <Td align="right" className="font-mono text-emerald-600">
                                            {num(salary.bonus) > 0 ? `+${formatMoney(salary.bonus)}` : '—'}
                                        </Td>
                                        <Td align="right" className="font-mono text-red-600">
                                            {num(salary.deduction) > 0 ? `−${formatMoney(salary.deduction)}` : '—'}
                                        </Td>
                                        <Td align="right" className="font-mono font-bold">
                                            {formatMoney(num(salary.amount) + num(salary.bonus) - num(salary.deduction))}
                                        </Td>
                                        <Td className="text-xs">{formatDate(salary.payment_date)}</Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card>
            </div>
        </AppLayout>
    );
}
