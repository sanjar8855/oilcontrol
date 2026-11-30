import ExpenseForm from '@/Components/ExpenseForm';
import { PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import type { Category, Expense } from '@/types';

export default function ExpensesEdit({ expense, categories }: { expense: Expense; categories: Category[] }) {
    return (
        <AppLayout title="Xarajatni tahrirlash">
            <PageHeader title={`${expense.title} — tahrirlash`} back={route('expenses.index')} />
            <ExpenseForm expense={expense} categories={categories} />
        </AppLayout>
    );
}
