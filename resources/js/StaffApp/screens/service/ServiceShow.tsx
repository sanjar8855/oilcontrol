import { CreditCard, Pencil, Trash2 } from 'lucide-react';
import { formatDate, formatKm, formatMoney, formatQty, num, PAYMENT_METHOD_LABELS } from '@/lib/format';
import type { ServiceLog } from '@/types';
import { useAction, usePage } from '../../lib/hooks';
import { useNav } from '../../lib/nav';
import { confirmAsk } from '../../lib/telegram';
import { Button, Gate, IconButton, Info, Row, Screen, Section } from '../../ui';
import { statusBadge, vehicleTitle } from '../common';

export default function ServiceShow({ id }: { id: number }) {
    const nav = useNav();
    const action = useAction();
    const state = usePage<{ serviceLog: ServiceLog }>(route('service-logs.show', id));

    const remove = async () => {
        if (await confirmAsk("Servis yozuvini o'chirmoqchimisiz?")) await action('delete', route('service-logs.destroy', id));
    };
    const cancelPayment = async (paymentId: number) => {
        if (await confirmAsk("Bu to'lovni bekor qilmoqchimisiz? Summa qarzga qaytadi.")) {
            await action('delete', route('payments.destroy', paymentId), undefined, 'stay');
            state.reload();
        }
    };

    return (
        <Screen
            title="Servis"
            action={
                <>
                    <IconButton onClick={() => nav.push('serviceEdit', { id })} label="Tahrirlash">
                        <Pencil className="size-5" />
                    </IconButton>
                    <IconButton onClick={remove} label="O'chirish">
                        <Trash2 className="size-5 text-red-500" />
                    </IconButton>
                </>
            }
        >
            <Gate state={state}>
                {({ serviceLog: s }) => (
                    <>
                        <Section>
                            <Row title={vehicleTitle(s.vehicle)} subtitle={s.vehicle?.client ? `${s.vehicle.client.name} · ${s.vehicle.client.phone}` : undefined} onClick={() => nav.push('vehicleShow', { id: s.vehicle_id })} />
                        </Section>
                        <Section>
                            <Info
                                items={[
                                    ['Sana', formatDate(s.service_date)],
                                    ['Xizmat', s.service_type],
                                    ['Probeg', formatKm(s.odometer_reading)],
                                    ['Keyingi servis', formatKm(s.odometer_reading + s.next_service_km)],
                                    ['Holat', statusBadge(s.payment_status)],
                                    ['Muddati', s.due_date ? formatDate(s.due_date) : null],
                                    ['Izoh', s.notes],
                                ]}
                            />
                        </Section>

                        <Section title="Mahsulot va xizmatlar">
                            {(s.products ?? []).map((p) => (
                                <Row key={p.id} title={p.name} subtitle={`${formatQty(p.pivot.quantity, p.unit)} × ${formatMoney(p.pivot.unit_price)}`} right={formatMoney(p.pivot.total_price)} />
                            ))}
                            {(s.manual_items ?? []).map((m, i) => (
                                <Row key={`m${i}`} title={m.name} subtitle={`${formatQty(m.quantity)} × ${formatMoney(m.unit_price)}`} right={formatMoney(m.total_price)} />
                            ))}
                            {num(s.labor_cost) > 0 && <Row title="Ish haqi" right={formatMoney(s.labor_cost)} />}
                            {num(s.discount_amount) > 0 && <Row title="Chegirma" right={`−${formatMoney(s.discount_amount)}`} />}
                            <Row title={<b>Jami</b>} right={formatMoney(s.total_amount)} />
                            <Row title="To'langan" right={formatMoney(s.paid_amount)} />
                            {num(s.remaining_amount) > 0 && <Row title="Qarz" right={<span className="text-red-600">{formatMoney(s.remaining_amount)}</span>} />}
                        </Section>

                        {num(s.remaining_amount) > 0 && (
                            <Button icon={<CreditCard className="size-5" />} onClick={() => nav.push('paymentCreate', { serviceLogId: s.id })}>
                                To'lov qabul qilish
                            </Button>
                        )}

                        {(s.payments ?? []).length > 0 && (
                            <Section title="To'lovlar">
                                {(s.payments ?? []).map((p) => (
                                    <Row
                                        key={p.id}
                                        title={formatMoney(p.amount)}
                                        subtitle={`${formatDate(p.payment_date)} · ${PAYMENT_METHOD_LABELS[p.payment_method] ?? p.payment_method}`}
                                        right={<span className="text-xs text-red-500">Bekor</span>}
                                        onClick={() => cancelPayment(p.id)}
                                    />
                                ))}
                            </Section>
                        )}
                    </>
                )}
            </Gate>
        </Screen>
    );
}
