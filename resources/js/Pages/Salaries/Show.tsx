import { Card, DescriptionList, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, num, PAYMENT_METHOD_LABELS } from '@/lib/format';
import type { Salary } from '@/types';

export default function SalariesShow({ salary }: { salary: Salary & { paid_by?: { name: string } | null; workshop?: { name: string } } }) {
    const total = num(salary.amount) + num(salary.bonus) - num(salary.deduction);
    return (
        <AppLayout title="Maosh to'lovi">
            <PageHeader title={`${salary.user?.name} — ${salary.month}`} back={route('salaries.index')} />
            <Card padded className="max-w-xl">
                <DescriptionList
                    items={[
                        ['Xodim', salary.user?.name],
                        ['Lavozim', salary.user?.position ?? '—'],
                        ['Filial', salary.branch?.name ?? '—'],
                        ['Oy', <span className="font-mono">{salary.month}</span>],
                        ["To'lov sanasi", formatDate(salary.payment_date)],
                        ['Usul', PAYMENT_METHOD_LABELS[salary.payment_method] ?? salary.payment_method],
                        ['Oklad', <span className="font-mono">{formatMoney(salary.amount)}</span>],
                        ['Bonus', <span className="font-mono text-emerald-600">+{formatMoney(salary.bonus)}</span>],
                        ['Ushlab qolish', <span className="font-mono text-red-600">−{formatMoney(salary.deduction)}</span>],
                        ['Jami berildi', <span className="font-mono text-lg font-bold">{formatMoney(total)}</span>],
                        ["To'ladi", salary.paid_by?.name ?? '—'],
                        ['Izoh', salary.notes || '—'],
                    ]}
                />
            </Card>
        </AppLayout>
    );
}
