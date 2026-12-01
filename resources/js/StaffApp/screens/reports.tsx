import { BellRing, Building2 } from 'lucide-react';
import { useState } from 'react';
import { formatMoney, formatNumber, formatQty, PAYMENT_METHOD_LABELS, today } from '@/lib/format';
import { usePage } from '../lib/hooks';
import { useNav } from '../lib/nav';
import { useIsDirector, useSession } from '../lib/session';
import { Field, Gate, Info, Input, Row, Screen, Section, Stat } from '../ui';
import { Chip } from './service/Pos';

type Period = 'today' | 'week' | 'month' | 'prev' | 'custom';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function range(period: Period, custom: { from: string; to: string }): { date_from: string; date_to: string } {
    const now = new Date();
    if (period === 'today') return { date_from: today(), date_to: today() };
    if (period === 'week') {
        const d = new Date(now);
        d.setDate(d.getDate() - 6);
        return { date_from: ymd(d), date_to: today() };
    }
    if (period === 'prev') {
        const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const last = new Date(now.getFullYear(), now.getMonth(), 0);
        return { date_from: ymd(first), date_to: ymd(last) };
    }
    if (period === 'custom') return { date_from: custom.from, date_to: custom.to };
    return { date_from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), date_to: today() };
}

function usePeriod() {
    const [period, setPeriod] = useState<Period>('month');
    const [custom, setCustom] = useState({ from: today().slice(0, 8) + '01', to: today() });
    const picker = (
        <>
            <div className="flex flex-wrap gap-2">
                {(
                    [
                        ['today', 'Bugun'],
                        ['week', '7 kun'],
                        ['month', 'Shu oy'],
                        ['prev', "O'tgan oy"],
                        ['custom', 'Oraliq'],
                    ] as [Period, string][]
                ).map(([p, l]) => (
                    <Chip key={p} active={period === p} onClick={() => setPeriod(p)}>
                        {l}
                    </Chip>
                ))}
            </div>
            {period === 'custom' && (
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Dan">
                        <Input type="date" value={custom.from} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
                    </Field>
                    <Field label="Gacha">
                        <Input type="date" value={custom.to} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
                    </Field>
                </div>
            )}
        </>
    );
    return { params: range(period, custom), picker };
}

type ReportProps = {
    summary: { sales_count: number; revenue: number; labor_revenue: number; cogs: number; expenses: number; net_profit: number; credit_extended: number };
    paymentsByMethod: Record<string, number>;
    topProducts: { id: number; name: string; unit: string; total_quantity: number | string; total_revenue: number | string }[];
    salesByMake: { make: string; services_count: number; total_revenue: number | string }[];
    inventory: { total_products: number; total_value: number; low_stock_count: number; out_of_stock_count: number };
};

export function Reports() {
    const nav = useNav();
    const { session } = useSession();
    const isDirector = useIsDirector();
    const { params, picker } = usePeriod();
    const state = usePage<ReportProps>(route('reports.index'), params);
    const branchesAvailable = isDirector && ['pro', 'maxsus'].includes(session.subscription?.plan ?? '');

    return (
        <Screen title="Hisobot">
            {picker}
            <Gate state={state}>
                {(r) => (
                    <>
                        <div className="grid grid-cols-2 gap-3">
                            <Stat label="Tushum" value={formatMoney(r.summary.revenue)} hint={`${r.summary.sales_count} ta servis`} />
                            <Stat label="Sof foyda" value={formatMoney(r.summary.net_profit)} tone={r.summary.net_profit >= 0 ? 'emerald' : 'red'} />
                            <Stat label="Xarajatlar" value={formatMoney(r.summary.expenses)} />
                            <Stat label="Nasiyaga berildi" value={formatMoney(r.summary.credit_extended)} tone={r.summary.credit_extended > 0 ? 'amber' : 'slate'} />
                        </div>
                        <Section title="Tafsilot">
                            <Info
                                items={[
                                    ['Ish haqi tushumi', formatMoney(r.summary.labor_revenue)],
                                    ['Mahsulot tannarxi', formatMoney(r.summary.cogs)],
                                    ...Object.entries(r.paymentsByMethod).map(([m, v]) => [PAYMENT_METHOD_LABELS[m] ?? m, formatMoney(v)] as [string, string]),
                                ]}
                            />
                        </Section>
                        {r.topProducts.length > 0 && (
                            <Section title="Eng ko'p sotilgan">
                                {r.topProducts.map((p) => (
                                    <Row key={p.id} title={p.name} subtitle={formatQty(p.total_quantity, p.unit)} right={formatMoney(p.total_revenue)} />
                                ))}
                            </Section>
                        )}
                        {r.salesByMake.length > 0 && (
                            <Section title="Mashina turlari bo'yicha">
                                {r.salesByMake.map((m) => (
                                    <Row key={m.make} title={m.make} subtitle={`${m.services_count} ta servis`} right={formatMoney(m.total_revenue)} />
                                ))}
                            </Section>
                        )}
                        <Section title="Ombor (hozir)">
                            <Info
                                items={[
                                    ['Mahsulotlar', formatNumber(r.inventory.total_products)],
                                    ['Ombor qiymati', formatMoney(r.inventory.total_value)],
                                    ['Kam qolgan', formatNumber(r.inventory.low_stock_count)],
                                    ['Tugagan', formatNumber(r.inventory.out_of_stock_count)],
                                ]}
                            />
                        </Section>
                    </>
                )}
            </Gate>
            <Section>
                <Row icon={<BellRing className="size-4" />} title="Eslatma samaradorligi" onClick={() => nav.push('reportReminders')} />
                {branchesAvailable && <Row icon={<Building2 className="size-4" />} title="Filiallarni solishtirish" onClick={() => nav.push('reportBranches')} />}
            </Section>
        </Screen>
    );
}

type Bucket = { total: number; returned: number; return_rate: number; revenue: number };

export function ReportReminders() {
    const { params, picker } = usePeriod();
    const state = usePage<{ report: { sent_total: number; with_reminder: Bucket; without_reminder: Bucket; by_branch: ({ name: string } & Bucket)[] | null } }>(route('reports.reminders'), params);
    return (
        <Screen title="Eslatma samaradorligi">
            {picker}
            <Gate state={state}>
                {({ report: r }) => (
                    <>
                        <Stat label="Yuborilgan eslatmalar" value={formatNumber(r.sent_total)} />
                        <div className="grid grid-cols-2 gap-3">
                            <Stat label="Eslatma bilan qaytdi" value={`${formatNumber(r.with_reminder.return_rate, 1)}%`} tone="emerald" hint={`${r.with_reminder.returned}/${r.with_reminder.total} · ${formatMoney(r.with_reminder.revenue)}`} />
                            <Stat label="Eslatmasiz qaytdi" value={`${formatNumber(r.without_reminder.return_rate, 1)}%`} hint={`${r.without_reminder.returned}/${r.without_reminder.total} · ${formatMoney(r.without_reminder.revenue)}`} />
                        </div>
                        {r.by_branch && r.by_branch.length > 0 && (
                            <Section title="Filiallar bo'yicha">
                                {r.by_branch.map((b) => (
                                    <Row key={b.name} title={b.name} subtitle={`${b.returned}/${b.total} qaytdi`} right={`${formatNumber(b.return_rate, 1)}%`} />
                                ))}
                            </Section>
                        )}
                    </>
                )}
            </Gate>
        </Screen>
    );
}

export function ReportBranches() {
    const { params, picker } = usePeriod();
    const state = usePage<{ branches: { id: number; name: string; sales_count: number; revenue: number; avg_ticket: number; expenses: number; net_profit: number; credit_extended: number; new_clients: number }[] }>(
        route('reports.branches'),
        params,
    );
    return (
        <Screen title="Filiallarni solishtirish">
            {picker}
            <Gate state={state}>
                {({ branches }) => (
                    <>
                        {branches.map((b) => (
                            <Section key={b.id} title={b.name}>
                                <Info
                                    items={[
                                        ['Tushum', formatMoney(b.revenue)],
                                        ['Servislar', formatNumber(b.sales_count)],
                                        ["O'rtacha chek", formatMoney(b.avg_ticket)],
                                        ['Xarajatlar', formatMoney(b.expenses)],
                                        ['Sof foyda', formatMoney(b.net_profit)],
                                        ['Nasiya', formatMoney(b.credit_extended)],
                                        ['Yangi mijozlar', formatNumber(b.new_clients)],
                                    ]}
                                />
                            </Section>
                        ))}
                    </>
                )}
            </Gate>
        </Screen>
    );
}
