import BarList from '@/Components/BarList';
import DateRangeFilter from '@/Components/DateRangeFilter';
import { Card, CardHeader, cx, EmptyState, PageHeader, Table, Td, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatMoney } from '@/lib/format';

interface Row {
    id: number;
    name: string;
    sales_count: number;
    revenue: number;
    avg_ticket: number;
    expenses: number;
    net_profit: number;
    credit_extended: number;
    new_clients: number;
}

export default function BranchComparison({ filters, branches }: { filters: { date_from: string; date_to: string }; branches: Row[] }) {
    const best = branches.reduce<Row | null>((top, row) => (!top || row.net_profit > top.net_profit ? row : top), null);

    return (
        <AppLayout title="Filiallarni solishtirish">
            <PageHeader title="Filiallarni solishtirish" description="Har bir filialning savdo, xarajat va foyda ko'rsatkichlari" back={route('reports.index')} />
            <DateRangeFilter routeName="reports.branches" from={filters.date_from} to={filters.date_to} />

            {branches.length === 0 ? (
                <Card>
                    <EmptyState title="Filiallar yo'q" />
                </Card>
            ) : (
                <>
                    <Card>
                        <CardHeader title="Daromad bo'yicha" />
                        <div className="p-5">
                            <BarList
                                items={[...branches].sort((a, b) => b.revenue - a.revenue).map((b) => ({ key: b.id, label: b.name, value: b.revenue, hint: `${b.sales_count} savdo` }))}
                                format={(v) => formatMoney(v)}
                            />
                        </div>
                    </Card>

                    <Card className="overflow-hidden">
                        <CardHeader title="Batafsil jadval" description={best ? `Eng foydali: ${best.name}` : undefined} />
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Filial</Th>
                                    <Th align="right">Savdolar</Th>
                                    <Th align="right">Daromad</Th>
                                    <Th align="right">O'rtacha chek</Th>
                                    <Th align="right">Xarajat</Th>
                                    <Th align="right">Foyda</Th>
                                    <Th align="right">Nasiya</Th>
                                    <Th align="right">Yangi mijoz</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {branches.map((row) => (
                                    <tr key={row.id}>
                                        <Td className="font-semibold">{row.name}</Td>
                                        <Td align="right" className="font-mono">
                                            {row.sales_count}
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatMoney(row.revenue)}
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatMoney(row.avg_ticket)}
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatMoney(row.expenses)}
                                        </Td>
                                        <Td align="right" className={cx('font-mono font-bold', row.net_profit >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                                            {formatMoney(row.net_profit)}
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {formatMoney(row.credit_extended)}
                                        </Td>
                                        <Td align="right" className="font-mono">
                                            {row.new_clients}
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </Card>
                </>
            )}
        </AppLayout>
    );
}
