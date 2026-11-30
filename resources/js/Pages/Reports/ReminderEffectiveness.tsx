import { BellOff, BellRing, Send } from 'lucide-react';
import type { ReactNode } from 'react';
import DateRangeFilter from '@/Components/DateRangeFilter';
import { Alert, Card, CardHeader, PageHeader, ProgressBar, StatCard, Table, Td, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney } from '@/lib/format';

interface Summary {
    total: number;
    returned: number;
    return_rate: number;
    revenue: number;
}

interface Props {
    filters: { date_from: string; date_to: string };
    report: {
        sent_total: number;
        with_reminder: Summary;
        without_reminder: Summary;
        by_branch: Record<string, { with_reminder: Summary; without_reminder: Summary }> | null;
    };
    canSeeBranchBreakdown: boolean;
    [key: string]: unknown;
}

function GroupCard({ title, icon, data, tone }: { title: string; icon: ReactNode; data: Summary; tone: 'emerald' | 'sky' }) {
    return (
        <Card padded className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
                {icon} {title}
            </div>
            <div className="font-mono text-3xl font-bold">{data.return_rate}%</div>
            <ProgressBar value={data.return_rate} tone={tone} />
            <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                    <div className="text-slate-500">Qaytgan / jami</div>
                    <div className="font-mono font-semibold">
                        {data.returned} / {data.total}
                    </div>
                </div>
                <div>
                    <div className="text-slate-500">Qayta tushum</div>
                    <div className="font-mono font-semibold">{formatMoney(data.revenue)}</div>
                </div>
            </div>
        </Card>
    );
}

export default function ReminderEffectiveness({ filters, report, canSeeBranchBreakdown }: Props) {
    const lift = report.with_reminder.return_rate - report.without_reminder.return_rate;

    return (
        <AppLayout title="Eslatma effektivligi">
            <PageHeader title="Telegram eslatma effektivligi" description="Eslatma olgan mijozlar olmaganlarga qaraganda qanchalik ko'p qaytib kelyapti" back={route('reports.index')} />

            <DateRangeFilter routeName="reports.reminders" from={filters.date_from} to={filters.date_to} />

            <div className="grid gap-4 md:grid-cols-3">
                <StatCard label="Yuborilgan eslatmalar" value={report.sent_total} icon={<Send className="size-4" />} />
                <StatCard
                    label="Qaytish farqi"
                    value={`${lift >= 0 ? '+' : ''}${lift.toFixed(1)} p.p.`}
                    tone={lift > 0 ? 'emerald' : lift < 0 ? 'red' : 'slate'}
                    hint="Eslatma olganlar va olmaganlar orasidagi farq"
                />
                <StatCard label="Eslatma orqali tushum" value={formatMoney(report.with_reminder.revenue)} tone="emerald" />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <GroupCard title="Eslatma olganlar" icon={<BellRing className="size-4 text-emerald-600" />} data={report.with_reminder} tone="emerald" />
                <GroupCard title="Eslatma olmaganlar" icon={<BellOff className="size-4 text-slate-400" />} data={report.without_reminder} tone="sky" />
            </div>

            {canSeeBranchBreakdown && report.by_branch ? (
                <Card className="overflow-hidden">
                    <CardHeader title="Filiallar kesimida" />
                    <Table>
                        <thead>
                            <tr>
                                <Th>Filial</Th>
                                <Th align="right">Eslatma bilan qaytish</Th>
                                <Th align="right">Eslatmasiz qaytish</Th>
                                <Th align="right">Eslatma tushumi</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {Object.entries(report.by_branch).map(([branch, row]) => (
                                <tr key={branch}>
                                    <Td className="font-medium">{branch}</Td>
                                    <Td align="right" className="font-mono">
                                        {row.with_reminder.return_rate}% <span className="text-slate-400">({row.with_reminder.returned}/{row.with_reminder.total})</span>
                                    </Td>
                                    <Td align="right" className="font-mono">
                                        {row.without_reminder.return_rate}% <span className="text-slate-400">({row.without_reminder.returned}/{row.without_reminder.total})</span>
                                    </Td>
                                    <Td align="right" className="font-mono">
                                        {formatMoney(row.with_reminder.revenue)}
                                    </Td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </Card>
            ) : (
                !canSeeBranchBreakdown && <Alert tone="violet">Filiallar kesimidagi tahlil Pro va Maxsus tariflarda mavjud.</Alert>
            )}
        </AppLayout>
    );
}
