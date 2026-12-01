import { CreditCard, Trash2 } from 'lucide-react';
import { formatDate, formatMoney, PAYMENT_METHOD_LABELS } from '@/lib/format';
import type { Payment, ServiceLog } from '@/types';
import { useAction, usePage, usePaged } from '../../lib/hooks';
import { useNav } from '../../lib/nav';
import { confirmAsk } from '../../lib/telegram';
import { Badge, Button, Gate, IconButton, Info, LoadMore, Row, Screen, Section, Stat } from '../../ui';
import { vehicleTitle } from '../common';

type Props = {
    payments: { data: Payment[]; current_page: number; last_page: number; total: number };
    debtLogs: ServiceLog[];
    summary: { total_debt: number; debtors: number; overdue: number; month_collected: number; by_method: Record<string, number> };
};

export function Payments() {
    const nav = useNav();
    const list = usePaged<Payment, Props>(route('payments.index'), {}, (p) => p.payments);
    return (
        <Screen title="To'lovlar va nasiya">
            <Button icon={<CreditCard className="size-5" />} onClick={() => nav.push('paymentCreate')}>
                To'lov qabul qilish
            </Button>
            <Gate state={list.state}>
                {(p) => (
                    <>
                        <div className="grid grid-cols-2 gap-3">
                            <Stat label="Umumiy qarz" value={formatMoney(p.summary.total_debt)} tone="red" hint={`${p.summary.debtors} qarzdor`} />
                            <Stat label="Bu oy yig'ildi" value={formatMoney(p.summary.month_collected)} tone="emerald" hint={p.summary.overdue ? `${p.summary.overdue} ta muddati o'tgan` : undefined} />
                        </div>
                        {p.debtLogs.length > 0 && (
                            <Section title="Qarzdorlar">
                                {p.debtLogs.map((s) => (
                                    <Row
                                        key={s.id}
                                        title={vehicleTitle(s.vehicle)}
                                        subtitle={`${s.vehicle?.client?.name ?? ''}${s.due_date ? ` · muddat ${formatDate(s.due_date)}` : ''}`}
                                        right={<span className="text-red-600">{formatMoney(s.remaining_amount)}</span>}
                                        onClick={() => nav.push('serviceShow', { id: s.id })}
                                    />
                                ))}
                            </Section>
                        )}
                        <Section title="To'lovlar tarixi">
                            {list.items.map((pay) => (
                                <Row
                                    key={pay.id}
                                    title={formatMoney(pay.amount)}
                                    subtitle={`${formatDate(pay.payment_date)} · ${vehicleTitle(pay.service_log?.vehicle)}`}
                                    rightSub={<Badge>{PAYMENT_METHOD_LABELS[pay.payment_method] ?? pay.payment_method}</Badge>}
                                    onClick={() => nav.push('paymentShow', { id: pay.id })}
                                />
                            ))}
                        </Section>
                    </>
                )}
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function PaymentShow({ id }: { id: number }) {
    const nav = useNav();
    const action = useAction();
    const state = usePage<{ payment: Payment }>(route('payments.show', id));
    const remove = async () => {
        if (await confirmAsk("To'lovni bekor qilmoqchimisiz? Summa qarzga qaytadi.")) await action('delete', route('payments.destroy', id));
    };
    return (
        <Screen
            title="To'lov"
            action={
                <IconButton onClick={remove} label="Bekor qilish">
                    <Trash2 className="size-5 text-red-500" />
                </IconButton>
            }
        >
            <Gate state={state}>
                {({ payment: p }) => (
                    <>
                        <Section>
                            <Info
                                items={[
                                    ['Summa', formatMoney(p.amount)],
                                    ['Sana', formatDate(p.payment_date)],
                                    ['Usul', PAYMENT_METHOD_LABELS[p.payment_method] ?? p.payment_method],
                                    ['Qabul qildi', p.user?.name],
                                    ['Izoh', p.notes],
                                ]}
                            />
                        </Section>
                        {p.service_log && (
                            <Section title="Servis">
                                <Row title={vehicleTitle(p.service_log.vehicle)} subtitle={`${formatDate(p.service_log.service_date)} · ${p.service_log.service_type}`} onClick={() => nav.push('serviceShow', { id: p.service_log_id })} />
                            </Section>
                        )}
                    </>
                )}
            </Gate>
        </Screen>
    );
}
