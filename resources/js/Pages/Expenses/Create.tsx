import ExpenseForm from '@/Components/ExpenseForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Category } from '@/types';

export default function ExpensesCreate({ categories }: { categories: Category[] }) {
    return (
        <AppLayout title="Yangi xarajat">
            <PageHeader title="Yangi xarajat" back={route('expenses.index')} />
            <ExpenseForm categories={categories} />
        </AppLayout>
    );
}
