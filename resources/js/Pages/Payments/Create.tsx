import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button, Card, cx, DescriptionList, Field, FormActions, Input, LinkButton, PageHeader, Select, Textarea } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, num, PAYMENT_METHOD_LABELS, today } from '@/lib/format';
import type { ServiceLog } from '@/types';

const METHODS = ['cash', 'card', 'click', 'payme', 'transfer', 'other'] as const;

export default function PaymentsCreate({ serviceLog, debtLogs }: { serviceLog: ServiceLog | null; debtLogs: ServiceLog[] }) {
    const form = useForm({
        service_log_id: serviceLog?.id ?? ('' as number | ''),
        amount: serviceLog ? String(num(serviceLog.remaining_amount)) : '',
        payment_date: today(),
        payment_method: 'cash' as (typeof METHODS)[number],
        notes: '',
    });

    const selected = serviceLog ?? debtLogs.find((log) => log.id === Number(form.data.service_log_id)) ?? null;
    const remaining = num(selected?.remaining_amount);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('payments.store'));
    };

    const back = serviceLog ? route('service-logs.show', serviceLog.id) : route('payments.index');

    return (
        <AppLayout title="To'lov qabul qilish">
            <PageHeader title="To'lov qabul qilish" description="Nasiya qarzini to'liq yoki qisman yopish" back={back} />

            <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
                <Card padded className="space-y-5 lg:col-span-2">
                    {!serviceLog && (
                        <Field label="Qarzli servis" error={form.errors.service_log_id} required>
                            <Select
                                value={form.data.service_log_id}
                                onChange={(e) => {
                                    const log = debtLogs.find((l) => l.id === Number(e.target.value));
                                    form.setData((data) => ({ ...data, service_log_id: e.target.value ? Number(e.target.value) : '', amount: log ? String(num(log.remaining_amount)) : '' }));
                                }}
                                required
                            >
                                <option value="">Tanlang</option>
                                {debtLogs.map((log) => (
                                    <option key={log.id} value={log.id}>
                                        {log.vehicle?.client?.name} — {log.vehicle?.plate_number} — {formatDate(log.service_date)} — qarz {formatMoney(log.remaining_amount)}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    )}

                    <div>
                        <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">To'lov usuli</div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {METHODS.map((method) => (
                                <button
                                    key={method}
                                    type="button"
                                    onClick={() => form.setData('payment_method', method)}
                                    className={cx(
                                        'rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors',
                                        form.data.payment_method === method
                                            ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200'
                                            : 'border-slate-200 hover:border-slate-300 dark:border-slate-700',
                                    )}
                                >
                                    {PAYMENT_METHOD_LABELS[method]}
                                </button>
                            ))}
                        </div>
                        {form.errors.payment_method && <p className="mt-1 text-xs text-red-600">{form.errors.payment_method}</p>}
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Summa (so'm)" error={form.errors.amount} required hint={remaining > 0 ? `Qolgan qarz: ${formatMoney(remaining)}` : undefined}>
                            <div className="flex gap-2">
                                <Input type="number" min={0.01} step="0.01" max={remaining || undefined} value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} className="font-mono font-bold" required />
                                {remaining > 0 && (
                                    <Button variant="secondary" onClick={() => form.setData('amount', String(remaining))}>
                                        To'liq
                                    </Button>
                                )}
                            </div>
                        </Field>
                        <Field label="Sana" error={form.errors.payment_date} required>
                            <Input type="date" value={form.data.payment_date} onChange={(e) => form.setData('payment_date', e.target.value)} required />
                        </Field>
                        <Field label="Izoh" error={form.errors.notes} className="sm:col-span-2">
                            <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} rows={2} />
                        </Field>
                    </div>

                    <FormActions>
                        <LinkButton href={back}>Bekor qilish</LinkButton>
                        <Button type="submit" loading={form.processing} disabled={!form.data.service_log_id}>
                            To'lovni saqlash
                        </Button>
                    </FormActions>
                </Card>

                <Card padded className="h-fit">
                    {selected ? (
                        <>
                            <div className="mb-3 flex items-center gap-2">
                                <PlateBadge plate={selected.vehicle?.plate_number ?? null} />
                                <span className="text-sm font-semibold">{selected.vehicle?.client?.name}</span>
                            </div>
                            <DescriptionList
                                items={[
                                    ['Servis', `#${selected.id} · ${formatDate(selected.service_date)}`],
                                    ['Jami', <span className="font-mono">{formatMoney(selected.total_amount)}</span>],
                                    ["To'langan", <span className="font-mono text-emerald-600">{formatMoney(selected.paid_amount)}</span>],
                                    ['Qarz', <span className="font-mono font-bold text-red-600">{formatMoney(selected.remaining_amount)}</span>],
                                    ['Muddat', formatDate(selected.due_date)],
                                ]}
                            />
                        </>
                    ) : (
                        <p className="text-sm text-slate-500">Servisni tanlang — qarz tafsilotlari shu yerda chiqadi.</p>
                    )}
                </Card>
            </form>
        </AppLayout>
    );
}
