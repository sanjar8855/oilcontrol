import { router, useForm } from '@inertiajs/react';
import { LogIn, Pencil } from 'lucide-react';
import type { FormEvent } from 'react';
import { Alert, Badge, Button, Card, CardHeader, DescriptionList, Field, Input, LinkButton, PageHeader, Select, Table, Td, Textarea, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, PLAN_LABELS, today } from '@/lib/format';
import type { Branch, Num, Workshop } from '@/types';

interface SubscriptionPayment {
    id: number;
    plan: string;
    amount: Num;
    method: string;
    period_days: number;
    paid_at: string | null;
    confirmed_by?: { name: string } | null;
}

interface Props {
    workshop: Workshop & {
        branches: Branch[];
        subscription_payments: SubscriptionPayment[];
        clients_count: number;
        products_count: number;
        categories_count: number;
        expenses_count: number;
        branches_count: number;
        inventories_count: number;
    };
    subscriptionStatus: {
        active: boolean;
        onTrial: boolean;
        daysRemaining: number | null;
        limits: { name: string; price: number | null; branches: number | null; users: number | null };
        usersCount: number;
    };
    plans: Record<string, { name: string; price: number | null; branches: number | null; users: number | null }>;
    [key: string]: unknown;
}

const METHOD_LABELS: Record<string, string> = { cash: 'Naqd', p2p: "Kartadan kartaga (P2P)", click: 'Click', payme: 'Payme' };

export default function WorkshopsShow({ workshop, subscriptionStatus, plans }: Props) {
    const initialPlan = ['start', 'pro', 'maxsus'].includes(workshop.subscription_plan) ? workshop.subscription_plan : 'start';
    const form = useForm({ plan: initialPlan, amount: String(plans[initialPlan]?.price ?? ''), method: 'cash', period_days: '30', paid_at: today(), notes: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('subscription-payments.store', workshop.id), { preserveScroll: true, onSuccess: () => form.reset('notes') });
    };

    const stats: [string, number][] = [
        ['Mijozlar', workshop.clients_count],
        ['Mahsulotlar', workshop.products_count],
        ['Kategoriyalar', workshop.categories_count],
        ['Xarajatlar', workshop.expenses_count],
        ['Filiallar', workshop.branches_count],
        ['Inventarizatsiya', workshop.inventories_count],
    ];

    return (
        <AppLayout title={workshop.name}>
            <PageHeader
                title={workshop.name}
                description={`${workshop.owner_name ?? workshop.user?.name ?? ''} · ${workshop.phone}`}
                back={route('workshops.index')}
                actions={
                    <>
                        <Button variant="secondary" icon={<LogIn className="size-4" />} onClick={() => router.post(route('workshops.switch', workshop.id))}>
                            Nomidan ishlash
                        </Button>
                        <LinkButton href={route('workshops.edit', workshop.id)} variant="primary" icon={<Pencil className="size-4" />}>
                            Tahrirlash
                        </LinkButton>
                    </>
                }
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {stats.map(([label, value]) => (
                    <Card key={label} className="p-3 text-center">
                        <div className="font-mono text-xl font-bold">{value}</div>
                        <div className="text-xs text-slate-500">{label}</div>
                    </Card>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Obuna holati" actions={subscriptionStatus.active ? <Badge tone="emerald">{subscriptionStatus.onTrial ? 'Sinov' : 'Faol'}</Badge> : <Badge tone="red">Tugagan</Badge>} />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    ['Tarif', PLAN_LABELS[workshop.subscription_plan] ?? workshop.subscription_plan],
                                    ['Tugash sanasi', formatDate(workshop.subscription_expires_at ?? workshop.trial_ends_at)],
                                    ['Qolgan kunlar', subscriptionStatus.daysRemaining ?? '—'],
                                    ['Filiallar', `${workshop.branches_count} / ${subscriptionStatus.limits.branches ?? '∞'}`],
                                    ['Xodimlar', `${subscriptionStatus.usersCount} / ${subscriptionStatus.limits.users ?? '∞'}`],
                                    ['Narx', subscriptionStatus.limits.price ? `${formatMoney(subscriptionStatus.limits.price)} / oy` : 'Kelishuv'],
                                ]}
                            />
                        </div>
                    </Card>
                    <Card>
                        <CardHeader title="Kontakt va direktor" />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    ['Telefon', <span className="font-mono">{workshop.phone}</span>],
                                    ['Email', workshop.email ?? '—'],
                                    ['Manzil', workshop.address ?? '—'],
                                    ['Direktor', workshop.user?.name ?? '—'],
                                    ['Login', <span className="font-mono">{workshop.user?.phone ?? '—'}</span>],
                                ]}
                            />
                        </div>
                    </Card>
                    <Card>
                        <CardHeader title="Filiallar" />
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {workshop.branches.length === 0 && <li className="px-5 py-3 text-sm text-slate-500">Filial yo'q</li>}
                            {workshop.branches.map((b) => (
                                <li key={b.id} className="flex items-center justify-between px-5 py-2.5 text-sm">
                                    <span>
                                        {b.name} {b.code && <span className="font-mono text-xs text-slate-500">({b.code})</span>}
                                    </span>
                                    {b.is_active ? <Badge tone="emerald">Faol</Badge> : <Badge>Nofaol</Badge>}
                                </li>
                            ))}
                        </ul>
                    </Card>
                </div>

                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader title="Obuna to'lovini qayd qilish" description="To'lov tasdiqlanadi va obuna muddati uzaytiriladi" />
                        <form onSubmit={submit} className="grid gap-4 p-5 sm:grid-cols-3">
                            {Object.keys(form.errors).length > 0 && (
                                <Alert tone="red" className="sm:col-span-3">
                                    {Object.values(form.errors).join(' · ')}
                                </Alert>
                            )}
                            <Field label="Tarif">
                                <Select
                                    value={form.data.plan}
                                    onChange={(e) => form.setData((d) => ({ ...d, plan: e.target.value, amount: plans[e.target.value]?.price ? String(plans[e.target.value].price) : d.amount }))}
                                >
                                    {Object.entries(plans).map(([key, plan]) => (
                                        <option key={key} value={key}>
                                            {plan.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Summa (so'm)">
                                <Input type="number" min={0} value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} className="font-mono" required />
                            </Field>
                            <Field label="Usul">
                                <Select value={form.data.method} onChange={(e) => form.setData('method', e.target.value)}>
                                    {Object.entries(METHOD_LABELS).map(([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Muddat (kun)">
                                <Input type="number" min={1} max={3650} value={form.data.period_days} onChange={(e) => form.setData('period_days', e.target.value)} />
                            </Field>
                            <Field label="To'langan sana">
                                <Input type="date" value={form.data.paid_at} onChange={(e) => form.setData('paid_at', e.target.value)} />
                            </Field>
                            <Field label="Izoh">
                                <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} rows={1} />
                            </Field>
                            <div className="sm:col-span-3">
                                <Button type="submit" loading={form.processing}>
                                    To'lovni tasdiqlash
                                </Button>
                            </div>
                        </form>
                    </Card>

                    <Card className="overflow-hidden">
                        <CardHeader title="To'lovlar tarixi" />
                        {workshop.subscription_payments.length === 0 ? (
                            <p className="px-5 py-6 text-center text-sm text-slate-500">To'lovlar yo'q</p>
                        ) : (
                            <Table>
                                <thead>
                                    <tr>
                                        <Th>Sana</Th>
                                        <Th>Tarif</Th>
                                        <Th align="right">Summa</Th>
                                        <Th>Usul</Th>
                                        <Th>Muddat</Th>
                                        <Th>Tasdiqladi</Th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {workshop.subscription_payments.map((p) => (
                                        <tr key={p.id}>
                                            <Td className="text-xs">{formatDate(p.paid_at)}</Td>
                                            <Td>{PLAN_LABELS[p.plan] ?? p.plan}</Td>
                                            <Td align="right" className="font-mono">
                                                {formatMoney(p.amount)}
                                            </Td>
                                            <Td className="text-xs">{METHOD_LABELS[p.method] ?? p.method}</Td>
                                            <Td className="text-xs">{p.period_days} kun</Td>
                                            <Td className="text-xs">{p.confirmed_by?.name ?? '—'}</Td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
