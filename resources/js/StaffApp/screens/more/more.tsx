import { Banknote, Building2, Car, CreditCard, Factory, Globe, KeyRound, Library, LogOut, Monitor, Pencil, Plus, Settings, Trash2, Truck, UserCircle2, Users, Wallet } from 'lucide-react';
import { useState } from 'react';
import { EMPLOYMENT_LABELS, formatDate, formatMoney, PAYMENT_METHOD_LABELS, ROLE_LABELS, today } from '@/lib/format';
import type { Expense, Salary, User } from '@/types';
import { str } from '../../form';
import { useAction, useForm, usePage, usePaged, useToast } from '../../lib/hooks';
import { send, type SendResult } from '../../lib/http';
import { useNav } from '../../lib/nav';
import { useCan, useSession } from '../../lib/session';
import { confirmAsk, haptic, inTelegram } from '../../lib/telegram';
import { Badge, Button, Empty, Field, Gate, IconButton, Info, Input, LoadMore, Row, Screen, SearchBar, Section, Segmented, Sheet, Stat } from '../../ui';
import FormScreen from '../FormScreen';
import { PAYMENT_METHODS } from '../common';

type Paged<T> = { data: T[]; current_page: number; last_page: number; total: number };

/* ---------- Menyu ---------- */

export function More() {
    const nav = useNav();
    const can = useCan();
    const { session, logout } = useSession();

    const items: [string, string, typeof Users, string][] = [
        ['suppliers', "Ta'minotchilar", Truck, 'suppliers.manage'],
        ['vehicles', 'Mashinalar', Car, 'vehicles.manage'],
        ['payments', "To'lovlar va nasiya", CreditCard, 'payments.manage'],
        ['expenses', 'Xarajatlar', Wallet, 'expenses.manage'],
        ['salaries', 'Oylik maoshlar', Banknote, 'salaries.manage'],
        ['users', 'Xodimlar', UserCircle2, 'users.manage'],
        ['branches', 'Filiallar', Building2, 'branches.manage'],
        ['workshopSettings', 'Kompaniya sozlamalari', Settings, 'workshop-settings.manage'],
        ['carMakes', 'Mashina modellari', Factory, 'car-makes.manage'],
        ['globalCatalog', 'Global katalog', Library, 'global-products.manage'],
    ];
    // Global katalog ochiq bo'lsa, mashina markalari o'sha yerda (5-bo'lim) — bu yerda takrorlanmaydi.
    const allowed = items.filter(([name, , , perm]) => can(perm) && !(name === 'carMakes' && can('global-products.manage')));

    const out = async () => {
        if (await confirmAsk(inTelegram ? "Ilovadan chiqasizmi? Telegram xabarnomalari kelishda davom etadi." : "Akkauntdan chiqasizmi?")) await logout();
    };

    return (
        <Screen title="Ko'proq">
            <Section>
                <Row icon={<UserCircle2 className="size-4" />} title={session.user.name} subtitle={`${ROLE_LABELS[session.user.role ?? ''] ?? session.user.role} · ${session.workshop?.name ?? ''}`} onClick={() => nav.push('profile')} />
            </Section>
            {session.subscription && (
                <p className="px-1 text-xs text-slate-500">
                    Tarif: {session.subscription.plan}
                    {session.subscription.daysRemaining !== null && ` · ${session.subscription.daysRemaining} kun qoldi`}
                </p>
            )}
            {allowed.length > 0 && (
                <Section>
                    {allowed.map(([name, label, Icon]) => (
                        <Row key={name} icon={<Icon className="size-4" />} title={label} onClick={() => nav.push(name)} />
                    ))}
                </Section>
            )}
            {!inTelegram && (
                <Section>
                    <Row icon={<Monitor className="size-4" />} title="Saytning to'liq versiyasi" subtitle="Kompyuterdagidek ko'rinish" onClick={() => (window.location.href = '/staff/desktop')} />
                </Section>
            )}
            <Section>
                <Row icon={<LogOut className="size-4" />} title="Chiqish" danger onClick={out} />
            </Section>
        </Screen>
    );
}

/* ---------- Profil ---------- */

export function Profile() {
    const { session, refresh } = useSession();
    const toast = useToast();
    const [pwOpen, setPwOpen] = useState(false);
    const form = useForm({ name: session.user.name, phone: session.user.phone });
    const [locale, setLocale] = useState(session.locale);

    const save = async () => {
        const res = await form.submit('patch', route('profile.update'), form.data);
        if (res?.ok) {
            toast.show('Saqlandi');
            await refresh();
        }
    };
    const changeLocale = async (l: string) => {
        setLocale(l);
        await send('patch', route('locale.update'), { locale: l });
        await refresh();
    };

    return (
        <Screen title="Profil">
            <div className="space-y-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
                <Field label="Ism" error={form.errors.name}>
                    <Input value={form.data.name} onChange={(e) => form.set('name', e.target.value)} />
                </Field>
                <Field label="Telefon" error={form.errors.phone}>
                    <Input type="tel" value={form.data.phone} onChange={(e) => form.set('phone', e.target.value)} />
                </Field>
            </div>
            <Button onClick={save} loading={form.processing}>
                Saqlash
            </Button>
            <Section title="Til">
                <div className="p-3">
                    <Segmented
                        value={locale}
                        onChange={changeLocale}
                        options={[
                            ['uz', "O'zbekcha"],
                            ['ru', 'Русский'],
                        ]}
                    />
                </div>
            </Section>
            <Section>
                <Row icon={<KeyRound className="size-4" />} title="Parolni o'zgartirish" onClick={() => setPwOpen(true)} />
                <Row icon={<Globe className="size-4" />} title="Saytda ochish" subtitle="oilcontrol.uz" onClick={() => window.open('/dashboard', '_blank')} />
            </Section>
            {pwOpen && <PasswordSheet onClose={() => setPwOpen(false)} />}
        </Screen>
    );
}

function PasswordSheet({ onClose }: { onClose: () => void }) {
    const toast = useToast();
    const form = useForm({ current_password: '', password: '', password_confirmation: '' });
    const save = async () => {
        const res = await form.submit('put', route('password.update'));
        if (res?.ok) {
            toast.show("Parol o'zgartirildi");
            onClose();
        }
    };
    return (
        <Sheet open onClose={onClose} title="Parolni o'zgartirish">
            <div className="space-y-3">
                <Field label="Joriy parol" error={form.errors.current_password}>
                    <Input type="password" value={form.data.current_password} onChange={(e) => form.set('current_password', e.target.value)} />
                </Field>
                <Field label="Yangi parol" error={form.errors.password}>
                    <Input type="password" value={form.data.password} onChange={(e) => form.set('password', e.target.value)} />
                </Field>
                <Field label="Takrorlang">
                    <Input type="password" value={form.data.password_confirmation} onChange={(e) => form.set('password_confirmation', e.target.value)} />
                </Field>
                <Button onClick={save} loading={form.processing}>
                    Saqlash
                </Button>
            </div>
        </Sheet>
    );
}

/* ---------- Xarajatlar ---------- */

export function Expenses() {
    const nav = useNav();
    const list = usePaged<Expense, { expenses: Paged<Expense>; statistics: { total: number; by_category: { category: string; total: number }[] } }>(route('expenses.index'), {}, (p) => p.expenses);
    return (
        <Screen
            title="Xarajatlar"
            action={
                <IconButton onClick={() => nav.push('expenseForm')} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <Gate state={list.state}>
                {(p) => (
                    <>
                        <Stat label="Jami xarajat" value={formatMoney(p.statistics.total)} />
                        {list.items.length === 0 ? (
                            <Empty icon={<Wallet className="size-6" />} text="Xarajat yo'q" />
                        ) : (
                            <Section>
                                {list.items.map((e) => (
                                    <Row key={e.id} title={e.title} subtitle={`${formatDate(e.expense_date)} · ${e.category}`} right={formatMoney(e.amount)} onClick={() => nav.push('expenseForm', { id: e.id })} />
                                ))}
                            </Section>
                        )}
                    </>
                )}
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function ExpenseForm({ id }: { id?: number }) {
    return (
        <FormScreen<Record<string, unknown>, { expense?: Expense; categories: { name: string; type: string; is_active: boolean }[] }>
            title={id ? 'Xarajat' : 'Yangi xarajat'}
            load={id ? route('expenses.edit', id) : route('expenses.create')}
            method={id ? 'put' : 'post'}
            url={id ? route('expenses.update', id) : route('expenses.store')}
            deleteUrl={id ? route('expenses.destroy', id) : undefined}
            initial={({ expense: e }) => ({
                title: str(e?.title),
                category: str(e?.category),
                amount: str(e?.amount),
                expense_date: e?.expense_date?.slice(0, 10) ?? today(),
                payment_method: e?.payment_method ?? 'Naqd',
                receipt_number: str(e?.receipt_number),
                description: str(e?.description),
            })}
            fields={(p) => [
                { name: 'title', label: 'Nomi', required: true },
                { name: 'category', label: 'Kategoriya', type: 'select', required: true, empty: 'Tanlang', options: p.categories.map((c) => [c.name, c.name]), hint: p.categories.length ? undefined : "Avval Mahsulotlar → Kategoriyalar'da xarajat kategoriyasini qo'shing" },
                { name: 'amount', label: "Summa (so'm)", type: 'number', required: true },
                { name: 'expense_date', label: 'Sana', type: 'date', required: true },
                { name: 'payment_method', label: "To'lov usuli", type: 'select', options: ['Naqd', 'Bank', 'Click', 'Payme'].map((m) => [m, m]) },
                { name: 'receipt_number', label: 'Chek raqami' },
                { name: 'description', label: 'Izoh', type: 'textarea' },
            ]}
            payload={(d) => ({ ...d, amount: Number(d.amount), receipt_number: d.receipt_number || null, description: d.description || null })}
        />
    );
}

/* ---------- Oylik maoshlar ---------- */

type SalaryIndex = {
    salaries: Paged<Salary>;
    payroll: { id: number; name: string; position: string | null; salary: number; branch: string | null; employment_status: string; paid: boolean }[];
    month: string;
    summary: { month_total: number; planned_total: number };
};

export function Salaries() {
    const nav = useNav();
    const [month, setMonth] = useState(today().slice(0, 7));
    const list = usePaged<Salary, SalaryIndex>(route('salaries.index'), { month }, (p) => p.salaries);
    return (
        <Screen
            title="Oylik maoshlar"
            action={
                <IconButton onClick={() => nav.push('salaryCreate', { month })} label="Berish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            <Gate state={list.state}>
                {(p) => (
                    <>
                        <div className="grid grid-cols-2 gap-3">
                            <Stat label="Berildi" value={formatMoney(p.summary.month_total)} tone="emerald" />
                            <Stat label="Reja" value={formatMoney(p.summary.planned_total)} />
                        </div>
                        {p.payroll.length > 0 && (
                            <Section title="Xodimlar">
                                {p.payroll.map((e) => (
                                    <Row
                                        key={e.id}
                                        title={e.name}
                                        subtitle={[e.position, e.branch].filter(Boolean).join(' · ')}
                                        right={formatMoney(e.salary)}
                                        rightSub={e.paid ? <Badge tone="emerald">berilgan</Badge> : <Badge tone="amber">berilmagan</Badge>}
                                        onClick={e.paid ? undefined : () => nav.push('salaryCreate', { month, userId: e.id })}
                                    />
                                ))}
                            </Section>
                        )}
                        {list.items.length > 0 && (
                            <Section title="To'lovlar">
                                {list.items.map((s) => (
                                    <Row key={s.id} title={s.user?.name ?? '—'} subtitle={`${formatDate(s.payment_date)} · ${PAYMENT_METHOD_LABELS[s.payment_method] ?? s.payment_method}`} right={formatMoney(Number(s.amount) + Number(s.bonus) - Number(s.deduction))} onClick={() => nav.push('salaryShow', { id: s.id })} />
                                ))}
                            </Section>
                        )}
                    </>
                )}
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function SalaryCreate({ month, userId }: { month?: string; userId?: number }) {
    return (
        <FormScreen<Record<string, unknown>, { employees: { id: number; name: string; salary: string | null; position: string | null }[]; defaultMonth: string }>
            title="Oylik berish"
            load={route('salaries.create')}
            loadParams={{ month, user_id: userId }}
            method="post"
            url={route('salaries.store')}
            initial={(p) => {
                const emp = p.employees.find((e) => e.id === userId);
                return { user_id: str(userId), amount: str(emp?.salary ? Number(emp.salary) : ''), month: month ?? p.defaultMonth, payment_date: today(), payment_method: 'cash', bonus: '', deduction: '', notes: '' };
            }}
            fields={(p) => [
                { name: 'user_id', label: 'Xodim', type: 'select', required: true, empty: 'Tanlang', options: p.employees.map((e) => [e.id, `${e.name}${e.position ? ` — ${e.position}` : ''}`]) },
                { name: 'month', label: 'Oy', type: 'month', required: true },
                { name: 'amount', label: "Summa (so'm)", type: 'number', required: true },
                { name: 'bonus', label: 'Bonus', type: 'number' },
                { name: 'deduction', label: 'Ushlab qolish', type: 'number' },
                { name: 'payment_date', label: "To'lov sanasi", type: 'date', required: true },
                { name: 'payment_method', label: "To'lov usuli", type: 'select', options: PAYMENT_METHODS },
                { name: 'notes', label: 'Izoh', type: 'textarea' },
            ]}
            payload={(d) => ({ ...d, user_id: Number(d.user_id), amount: Number(d.amount), bonus: d.bonus === '' ? 0 : Number(d.bonus), deduction: d.deduction === '' ? 0 : Number(d.deduction), notes: d.notes || null })}
        />
    );
}

export function SalaryShow({ id }: { id: number }) {
    const action = useAction();
    const state = usePage<{ salary: Salary & { paid_by?: { name: string } | null } }>(route('salaries.show', id));
    const remove = async () => {
        if (await confirmAsk("Bu to'lovni o'chirmoqchimisiz?")) await action('delete', route('salaries.destroy', id));
    };
    return (
        <Screen
            title="Oylik"
            action={
                <IconButton onClick={remove} label="O'chirish">
                    <Trash2 className="size-5 text-red-500" />
                </IconButton>
            }
        >
            <Gate state={state}>
                {({ salary: s }) => (
                    <Section>
                        <Info
                            items={[
                                ['Xodim', s.user?.name],
                                ['Oy', s.month],
                                ['Summa', formatMoney(s.amount)],
                                ['Bonus', Number(s.bonus) ? formatMoney(s.bonus) : null],
                                ['Ushlab qolish', Number(s.deduction) ? formatMoney(s.deduction) : null],
                                ['Jami', formatMoney(Number(s.amount) + Number(s.bonus) - Number(s.deduction))],
                                ['Sana', formatDate(s.payment_date)],
                                ['Usul', PAYMENT_METHOD_LABELS[s.payment_method] ?? s.payment_method],
                                ['Berdi', s.paid_by?.name],
                                ['Izoh', s.notes],
                            ]}
                        />
                    </Section>
                )}
            </Gate>
        </Screen>
    );
}

/* ---------- Xodimlar ---------- */

export function UsersList() {
    const nav = useNav();
    const list = usePaged<User & { branch?: { name: string } | null }, { users: Paged<User & { branch?: { name: string } | null }> }>(route('users.index'), {}, (p) => p.users);
    return (
        <Screen
            title="Xodimlar"
            action={
                <IconButton onClick={() => nav.push('userForm')} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <Gate state={list.state}>
                {() => (
                    <Section>
                        {list.items.map((u) => {
                            const status = EMPLOYMENT_LABELS[u.employment_status ?? 'active'];
                            return (
                                <Row
                                    key={u.id}
                                    title={u.name}
                                    subtitle={[ROLE_LABELS[u.role ?? ''] ?? u.role, u.branch?.name, u.phone].filter(Boolean).join(' · ')}
                                    rightSub={status && status[1] !== 'emerald' ? <Badge tone={status[1]}>{status[0]}</Badge> : undefined}
                                    onClick={() => nav.push('userShow', { id: u.id })}
                                />
                            );
                        })}
                    </Section>
                )}
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function UserShow({ id }: { id: number }) {
    const nav = useNav();
    const action = useAction();
    const state = usePage<{ user: User & { branch?: { name: string } | null; salaries?: Salary[] } }>(route('users.show', id));
    const remove = async () => {
        if (await confirmAsk("Xodimni o'chirmoqchimisiz?")) await action('delete', route('users.destroy', id));
    };
    return (
        <Screen
            title="Xodim"
            action={
                <>
                    <IconButton onClick={() => nav.push('userForm', { id })} label="Tahrirlash">
                        <Pencil className="size-5" />
                    </IconButton>
                    <IconButton onClick={remove} label="O'chirish">
                        <Trash2 className="size-5 text-red-500" />
                    </IconButton>
                </>
            }
        >
            <Gate state={state}>
                {({ user: u }) => (
                    <>
                        <Section>
                            <Info
                                items={[
                                    ['Ism', u.name],
                                    ['Telefon', u.phone],
                                    ['Lavozim', u.position],
                                    ['Rol', ROLE_LABELS[u.role ?? ''] ?? u.role],
                                    ['Filial', u.branch?.name],
                                    ['Oylik', u.salary ? formatMoney(u.salary) : null],
                                    ['Ishga kirgan', u.hire_date ? formatDate(u.hire_date) : null],
                                    ['Holat', EMPLOYMENT_LABELS[u.employment_status ?? 'active']?.[0]],
                                    ['Telegram', u.telegram_verified_at ? 'ulangan' : 'ulanmagan'],
                                ]}
                            />
                        </Section>
                        {(u.salaries ?? []).length > 0 && (
                            <Section title="Oyliklar">
                                {(u.salaries ?? []).map((s) => (
                                    <Row key={s.id} title={s.month} subtitle={formatDate(s.payment_date)} right={formatMoney(s.amount)} onClick={() => nav.push('salaryShow', { id: s.id })} />
                                ))}
                            </Section>
                        )}
                    </>
                )}
            </Gate>
        </Screen>
    );
}

type UserFormProps = { user?: User; branches: { id: number; name: string }[]; roles: { value: string; label: string }[] };

export function UserForm({ id }: { id?: number }) {
    return (
        <FormScreen<Record<string, unknown>, UserFormProps>
            title={id ? 'Xodimni tahrirlash' : 'Yangi xodim'}
            load={id ? route('users.edit', id) : route('users.create')}
            method={id ? 'put' : 'post'}
            url={id ? route('users.update', id) : route('users.store')}
            initial={({ user: u }) => ({
                name: str(u?.name),
                phone: str(u?.phone) || '+998',
                role: u?.role ?? 'manager',
                branch_id: str(u?.branch_id),
                position: str(u?.position),
                salary: str(u?.salary),
                hire_date: str(u?.hire_date).slice(0, 10),
                employment_status: u?.employment_status ?? 'active',
                password: '',
                password_confirmation: '',
            })}
            fields={(p) => [
                { name: 'name', label: 'Ism', required: true },
                { name: 'phone', label: 'Telefon (login)', type: 'tel', required: true },
                { name: 'role', label: 'Rol', type: 'select', options: p.roles.map((r) => [r.value, r.label]) },
                { name: 'branch_id', label: 'Filial', type: 'select', empty: '—', options: p.branches.map((b) => [b.id, b.name]), show: (d) => d.role !== 'director' },
                { name: 'position', label: 'Lavozim' },
                { name: 'salary', label: "Oylik (so'm)", type: 'number' },
                { name: 'hire_date', label: 'Ishga kirgan sana', type: 'date' },
                { name: 'employment_status', label: 'Holat', type: 'select', options: Object.entries(EMPLOYMENT_LABELS).map(([k, [l]]) => [k, l]) },
                { name: 'password', label: id ? "Yangi parol (o'zgartirish uchun)" : 'Parol', type: 'password', required: !id },
                { name: 'password_confirmation', label: 'Parolni takrorlang', type: 'password' },
            ]}
            payload={(d) => ({
                ...d,
                branch_id: d.role === 'director' || !d.branch_id ? null : Number(d.branch_id),
                salary: d.salary === '' ? null : Number(d.salary),
                hire_date: d.hire_date || null,
                position: d.position || null,
                password: d.password || null,
                password_confirmation: d.password_confirmation || null,
            })}
        />
    );
}

/* ---------- Filiallar ---------- */

type BranchRow = { id: number; name: string; code: string | null; address: string | null; phone: string | null; email: string | null; is_active: boolean; users_count?: number; clients_count?: number; products_count?: number };

export function Branches() {
    const nav = useNav();
    const list = usePaged<BranchRow, { branches: Paged<BranchRow> }>(route('branches.index'), {}, (p) => p.branches);
    return (
        <Screen
            title="Filiallar"
            action={
                <IconButton onClick={() => nav.push('branchForm')} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty icon={<Building2 className="size-6" />} text="Filial yo'q" />
                    ) : (
                        <Section>
                            {list.items.map((b) => (
                                <Row
                                    key={b.id}
                                    title={b.name}
                                    subtitle={`${b.users_count ?? 0} xodim · ${b.clients_count ?? 0} mijoz · ${b.products_count ?? 0} mahsulot`}
                                    rightSub={b.is_active ? undefined : <Badge>nofaol</Badge>}
                                    onClick={() => nav.push('branchForm', { id: b.id, branch: b })}
                                />
                            ))}
                        </Section>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function BranchForm({ id }: { id?: number }) {
    return (
        <FormScreen<Record<string, unknown>, { branch?: BranchRow }>
            title={id ? 'Filial' : 'Yangi filial'}
            load={id ? route('branches.edit', id) : null}
            method={id ? 'put' : 'post'}
            url={id ? route('branches.update', id) : route('branches.store')}
            deleteUrl={id ? route('branches.destroy', id) : undefined}
            initial={({ branch: b }) => ({ name: str(b?.name), code: str(b?.code), address: str(b?.address), phone: str(b?.phone), email: str(b?.email), is_active: b?.is_active ?? true })}
            fields={() => [
                { name: 'name', label: 'Nomi', required: true },
                { name: 'code', label: 'Kod' },
                { name: 'address', label: 'Manzil' },
                { name: 'phone', label: 'Telefon', type: 'tel' },
                { name: 'email', label: 'Email', type: 'email' },
                { name: 'is_active', label: 'Faol', type: 'toggle' },
            ]}
            payload={(d) => ({ ...d, code: d.code || null, address: d.address || null, phone: d.phone || null, email: d.email || null })}
        />
    );
}

/* ---------- Kompaniya sozlamalari ---------- */

export function WorkshopSettings() {
    return (
        <FormScreen<{ cashback_percent: string }, { settings: { cashback_percent: number } }>
            title="Kompaniya sozlamalari"
            load={route('workshop-settings.edit')}
            method="put"
            url={route('workshop-settings.update')}
            initial={({ settings }) => ({ cashback_percent: String(settings.cashback_percent) })}
            fields={() => [{ name: 'cashback_percent', label: 'Cashback foizi (%)', type: 'number', required: true, hint: "Mijoz pul bilan to'lagan summadan shuncha foiz cashback yig'iladi. 0 — o'chirilgan." }]}
            payload={(d) => ({ cashback_percent: d.cashback_percent.replace(',', '.') })}
        />
    );
}

/* ---------- Mashina modellari ---------- */

type LinkedProduct = { id: number; name: string; unit: string; pivot: { quantity: string } };
type CarModel = {
    id: number;
    car_make_id: number;
    name: string;
    oil_capacity_liters: string | null;
    antifreeze_capacity_min_liters: string | null;
    antifreeze_capacity_max_liters: string | null;
    products: LinkedProduct[];
    /** Faqat global katalog huquqi bo'lsa (superadmin) keladi. */
    global_products?: LinkedProduct[];
};
type CarMake = { id: number; name: string; sort_order: number; car_models: CarModel[] };
type CarMakeSummary = { id: number; name: string; sort_order: number; car_models_count: number; car_models: { id: number; name: string }[] };
type WorkshopProduct = { id: number; name: string; unit: string };
type CarMakesPage<M> = { carMakes: M[]; products: WorkshopProduct[]; hasWorkshop: boolean };

const numOrNull = (v: string | undefined) => (v === undefined || v === '' ? null : Number(String(v).replace(',', '.')));

/**
 * Bu ekranlarda server har doim /car-makes'ga redirect qiladi — umumiy useAfterSave
 * bizni markalar ro'yxatiga qaytarib yuborardi, shuning uchun joyida qolib faqat xabar ko'rsatamiz.
 */
function useStay() {
    const toast = useToast();
    return (res: SendResult | null) => {
        if (!res?.ok) return false;
        haptic('success');
        if (res.flash?.success) toast.show(res.flash.success);
        return true;
    };
}

/** Markalar ro'yxati → marka ichiga kirib modellar. */
export function CarMakes() {
    const nav = useNav();
    const state = usePage<CarMakesPage<CarMakeSummary>>(route('car-makes.index'), { summary: 1 });
    const [creating, setCreating] = useState(false);
    const [query, setQuery] = useState('');
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    // Har bir so'z marka yoki model nomida bo'lishi kerak: "chev cap" → Chevrolet Captiva.
    const hit = (text: string) => tokens.every((t) => text.toLowerCase().includes(t));

    return (
        <Screen
            title="Mashina markalari"
            subtitle="Global katalog"
            action={
                <IconButton onClick={() => setCreating(true)} label="Marka qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <div className="mb-3">
                <SearchBar value={query} onChange={setQuery} placeholder="Marka yoki model…" delay={0} />
            </div>
            <Gate state={state}>
                {({ carMakes }) => {
                    if (tokens.length > 0) {
                        const makes = carMakes.filter((m) => hit(m.name));
                        const models = carMakes.flatMap((m) => m.car_models.filter((cm) => hit(`${m.name} ${cm.name}`)).map((cm) => ({ ...cm, make: m })));
                        if (makes.length === 0 && models.length === 0) return <Empty text="Hech narsa topilmadi" />;
                        return (
                            <>
                                {makes.length > 0 && (
                                    <Section title="Markalar">
                                        {makes.map((m) => (
                                            <Row key={m.id} icon={<Car className="size-4" />} title={m.name} right={m.car_models_count} rightSub="model" onClick={() => nav.push('carMakeModels', { make_id: m.id, title: m.name })} />
                                        ))}
                                    </Section>
                                )}
                                {models.length > 0 && (
                                    <Section title="Modellar">
                                        {models.map((cm) => (
                                            <Row key={cm.id} title={cm.name} subtitle={cm.make.name} onClick={() => nav.push('carModelShow', { make_id: cm.make.id, model_id: cm.id })} />
                                        ))}
                                    </Section>
                                )}
                            </>
                        );
                    }
                    return carMakes.length === 0 ? (
                        <Empty text="Marka yo'q" />
                    ) : (
                        <Section title="Markalar">
                            {carMakes.map((m) => (
                                <Row key={m.id} icon={<Car className="size-4" />} title={m.name} right={m.car_models_count} rightSub="model" onClick={() => nav.push('carMakeModels', { make_id: m.id, title: m.name })} />
                            ))}
                        </Section>
                    );
                }}
            </Gate>
            {creating && <MakeSheet onClose={() => setCreating(false)} onDone={() => { setCreating(false); state.reload(); }} />}
        </Screen>
    );
}

/** Bitta markaning modellari. */
export function CarMakeModels({ make_id, title }: { make_id: number; title?: string }) {
    const nav = useNav();
    const state = usePage<CarMakesPage<CarMake>>(route('car-makes.index'), { make_id });
    const [sheet, setSheet] = useState<'make' | 'model' | null>(null);
    const make = state.data?.carMakes[0];

    return (
        <Screen
            title={make?.name ?? title ?? 'Marka'}
            action={
                make && (
                    <IconButton onClick={() => setSheet('make')} label="Markani tahrirlash">
                        <Pencil className="size-5" />
                    </IconButton>
                )
            }
        >
            <Gate state={state}>
                {({ carMakes }) =>
                    !carMakes[0] ? (
                        <Empty text="Marka topilmadi" />
                    ) : (
                        <Section
                            title="Modellar"
                            action={
                                <button type="button" className="text-sm font-semibold text-amber-600" onClick={() => setSheet('model')}>
                                    + Model
                                </button>
                            }
                        >
                            {carMakes[0].car_models.length === 0 && <Row title="Model yo'q" />}
                            {carMakes[0].car_models.map((cm) => (
                                <Row
                                    key={cm.id}
                                    title={cm.name}
                                    subtitle={cm.oil_capacity_liters ? `Moy: ${Number(cm.oil_capacity_liters)} L` : undefined}
                                    right={cm.products.length || undefined}
                                    rightSub={cm.products.length ? 'mahsulot' : undefined}
                                    onClick={() => nav.push('carModelShow', { make_id, model_id: cm.id })}
                                />
                            ))}
                        </Section>
                    )
                }
            </Gate>
            {sheet === 'make' && make && (
                <MakeSheet
                    make={make}
                    onClose={() => setSheet(null)}
                    onDone={(deleted) => {
                        setSheet(null);
                        if (deleted) nav.pop();
                        else state.reload();
                    }}
                />
            )}
            {sheet === 'model' && (
                <ModelSheet
                    makeId={make_id}
                    onClose={() => setSheet(null)}
                    onDone={() => {
                        setSheet(null);
                        state.reload();
                    }}
                />
            )}
        </Screen>
    );
}

/** Model sahifasi: asosiy ma'lumot + kompaniyaning bog'langan mahsulotlari. */
export function CarModelShow({ make_id, model_id }: { make_id: number; model_id: number }) {
    const nav = useNav();
    const state = usePage<CarMakesPage<CarMake>>(route('car-makes.index'), { make_id });
    const [editing, setEditing] = useState(false);
    const make = state.data?.carMakes[0];
    const model = make?.car_models.find((cm) => cm.id === model_id);
    const litres = (v: string | null) => (v ? `${Number(v)} L` : '—');

    return (
        <Screen
            title={model?.name ?? 'Model'}
            subtitle={make?.name}
            action={
                model && (
                    <IconButton onClick={() => setEditing(true)} label="Tahrirlash">
                        <Pencil className="size-5" />
                    </IconButton>
                )
            }
        >
            <Gate state={state}>
                {(p) =>
                    !model ? (
                        <Empty text="Model topilmadi" />
                    ) : (
                        <>
                            <Section title="Asosiy ma'lumot">
                                <Info
                                    items={[
                                        ['Moy hajmi', litres(model.oil_capacity_liters)],
                                        ['Antifriz', model.antifreeze_capacity_min_liters || model.antifreeze_capacity_max_liters ? `${litres(model.antifreeze_capacity_min_liters)} – ${litres(model.antifreeze_capacity_max_liters)}` : '—'],
                                    ]}
                                />
                            </Section>
                            {model.global_products && <GlobalModelProducts model={model} onChanged={state.reload} />}
                            {!p.hasWorkshop ? (
                                <Empty text="Mahsulot bog'lash uchun avval kompaniyani tanlang" />
                            ) : (
                                <ModelProducts model={model} products={p.products} onChanged={state.reload} />
                            )}
                        </>
                    )
                }
            </Gate>
            {editing && model && (
                <ModelSheet
                    makeId={make_id}
                    model={model}
                    onClose={() => setEditing(false)}
                    onDone={(deleted) => {
                        setEditing(false);
                        if (deleted) nav.pop();
                        else state.reload();
                    }}
                />
            )}
        </Screen>
    );
}

function MakeSheet({ make, onClose, onDone }: { make?: { id: number; name: string; sort_order: number }; onClose: () => void; onDone: (deleted: boolean) => void }) {
    const stay = useStay();
    const form = useForm<Record<string, string>>({ name: make?.name ?? '', sort_order: str(make?.sort_order) });

    const save = async () => {
        const payload = { name: form.data.name, sort_order: numOrNull(form.data.sort_order) };
        const res = make ? await form.submit('put', route('car-makes.update', make.id), payload) : await form.submit('post', route('car-makes.store'), payload);
        if (stay(res)) onDone(false);
    };
    const remove = async () => {
        if (!make || !(await confirmAsk(`${make.name} markasi va uning barcha modellari o'chirilsinmi?`))) return;
        if (stay(await form.submit('delete', route('car-makes.destroy', make.id), {}))) onDone(true);
    };

    return (
        <Sheet open onClose={onClose} title={make ? 'Marka' : 'Yangi marka'}>
            <div className="space-y-3">
                <Field label="Nomi" error={form.errors.name}>
                    <Input value={form.data.name ?? ''} onChange={(e) => form.set('name', e.target.value)} />
                </Field>
                <Field label="Tartib raqami" error={form.errors.sort_order}>
                    <Input inputMode="numeric" value={form.data.sort_order ?? ''} onChange={(e) => form.set('sort_order', e.target.value)} />
                </Field>
                <Button onClick={save} loading={form.processing}>
                    Saqlash
                </Button>
                {make && (
                    <Button variant="danger" onClick={remove}>
                        O'chirish
                    </Button>
                )}
            </div>
        </Sheet>
    );
}

function ModelSheet({ makeId, model, onClose, onDone }: { makeId: number; model?: CarModel; onClose: () => void; onDone: (deleted: boolean) => void }) {
    const stay = useStay();
    const form = useForm<Record<string, string>>({
        name: model?.name ?? '',
        oil_capacity_liters: str(model?.oil_capacity_liters),
        antifreeze_capacity_min_liters: str(model?.antifreeze_capacity_min_liters),
        antifreeze_capacity_max_liters: str(model?.antifreeze_capacity_max_liters),
    });

    const save = async () => {
        const d = form.data;
        const payload = {
            car_make_id: makeId,
            name: d.name,
            oil_capacity_liters: numOrNull(d.oil_capacity_liters),
            antifreeze_capacity_min_liters: numOrNull(d.antifreeze_capacity_min_liters),
            antifreeze_capacity_max_liters: numOrNull(d.antifreeze_capacity_max_liters),
        };
        const res = model ? await form.submit('put', route('car-makes.models.update', model.id), payload) : await form.submit('post', route('car-makes.models.store'), payload);
        if (stay(res)) onDone(false);
    };
    const remove = async () => {
        if (!model || !(await confirmAsk(`${model.name} o'chirilsinmi?`))) return;
        if (stay(await form.submit('delete', route('car-makes.models.destroy', model.id), {}))) onDone(true);
    };

    return (
        <Sheet open onClose={onClose} title={model ? 'Model' : 'Yangi model'}>
            <div className="space-y-3">
                <Field label="Nomi" error={form.errors.name}>
                    <Input value={form.data.name ?? ''} onChange={(e) => form.set('name', e.target.value)} />
                </Field>
                <Field label="Moy hajmi (L)" error={form.errors.oil_capacity_liters}>
                    <Input inputMode="decimal" value={form.data.oil_capacity_liters ?? ''} onChange={(e) => form.set('oil_capacity_liters', e.target.value)} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Antifriz min (L)" error={form.errors.antifreeze_capacity_min_liters}>
                        <Input inputMode="decimal" value={form.data.antifreeze_capacity_min_liters ?? ''} onChange={(e) => form.set('antifreeze_capacity_min_liters', e.target.value)} />
                    </Field>
                    <Field label="Antifriz max (L)" error={form.errors.antifreeze_capacity_max_liters}>
                        <Input inputMode="decimal" value={form.data.antifreeze_capacity_max_liters ?? ''} onChange={(e) => form.set('antifreeze_capacity_max_liters', e.target.value)} />
                    </Field>
                </div>
                <Button onClick={save} loading={form.processing}>
                    Saqlash
                </Button>
                {model && (
                    <Button variant="danger" onClick={remove}>
                        O'chirish
                    </Button>
                )}
            </div>
        </Sheet>
    );
}

/** Model'ga bog'langan kompaniya mahsulotlari: qatorda nom + miqdor; bosilsa — miqdorni o'zgartirish yoki uzish. */
function ModelProducts({ model, products, onChanged }: { model: CarModel; products: WorkshopProduct[]; onChanged: () => void }) {
    const stay = useStay();
    const toast = useToast();
    const [busy, setBusy] = useState(false);
    const [editing, setEditing] = useState<LinkedProduct | null>(null);
    const [adding, setAdding] = useState(false);
    const [query, setQuery] = useState('');
    const [picked, setPicked] = useState<WorkshopProduct | null>(null);
    const [qty, setQty] = useState('');

    const defaultQty = model.oil_capacity_liters ? str(Number(model.oil_capacity_liters)) : '1';
    const linkedIds = new Set(model.products.map((p) => p.id));
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = tokens.length ? products.filter((p) => !linkedIds.has(p.id) && tokens.every((t) => p.name.toLowerCase().includes(t))).slice(0, 30) : [];
    const qtyNum = Number(qty.replace(',', '.'));

    const run = async (method: 'post' | 'put' | 'delete', url: string, data?: unknown) => {
        setBusy(true);
        const res = await send(method, url, data);
        setBusy(false);
        if (!res.ok) {
            haptic('error');
            toast.show(res.flash?.error ?? Object.values(res.errors)[0] ?? 'Xatolik', 'error');
            return false;
        }
        stay(res);
        onChanged();
        return true;
    };

    const openEdit = (p: LinkedProduct) => {
        setEditing(p);
        setQty(str(Number(p.pivot.quantity)));
    };
    const openAdd = () => {
        setAdding(true);
        setPicked(null);
        setQuery('');
    };
    const pick = (p: WorkshopProduct) => {
        setPicked(p);
        setQty(defaultQty);
    };

    const saveQty = async () => {
        if (editing && qtyNum > 0 && (await run('put', route('car-makes.models.products.update', [model.id, editing.id]), { quantity: qtyNum }))) setEditing(null);
    };
    const detach = async () => {
        if (editing && (await confirmAsk(`${editing.name} mashinadan uzilsinmi?`)) && (await run('delete', route('car-makes.models.products.detach', [model.id, editing.id])))) setEditing(null);
    };
    const attach = async () => {
        if (picked && qtyNum > 0 && (await run('post', route('car-makes.models.products.attach', model.id), { product_id: picked.id, quantity: qtyNum }))) setAdding(false);
    };

    return (
        <>
            <Section
                title={`Bog'langan mahsulotlar (${model.products.length})`}
                action={
                    products.length > 0 && (
                        <button type="button" className="text-sm font-semibold text-amber-600" onClick={openAdd}>
                            + Qo'shish
                        </button>
                    )
                }
            >
                {products.length === 0 && <Row title="Kompaniyada hali mahsulot yo'q" />}
                {products.length > 0 && model.products.length === 0 && <Row title="Hali mahsulot bog'lanmagan" />}
                {model.products.map((p) => (
                    <button key={p.id} type="button" onClick={() => openEdit(p)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50 dark:active:bg-slate-800/60">
                        <span className="min-w-0 flex-1 text-[15px] leading-snug">{p.name}</span>
                        <span className="shrink-0 rounded-lg bg-amber-50 px-2 py-1 text-sm font-semibold text-amber-700 [font-variant-numeric:tabular-nums] dark:bg-amber-950 dark:text-amber-300">
                            {Number(p.pivot.quantity)} {p.unit}
                        </span>
                    </button>
                ))}
            </Section>

            {editing && (
                <Sheet open onClose={() => setEditing(null)} title={editing.name}>
                    <div className="space-y-3">
                        <Field label={`Miqdor (${editing.unit})`}>
                            <Input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
                        </Field>
                        <Button onClick={saveQty} loading={busy} disabled={!(qtyNum > 0)}>
                            Saqlash
                        </Button>
                        <Button variant="danger" onClick={detach} disabled={busy}>
                            Mashinadan uzish
                        </Button>
                    </div>
                </Sheet>
            )}

            {adding && (
                <Sheet open onClose={() => setAdding(false)} title={picked ? picked.name : "Mahsulot qo'shish"}>
                    {picked ? (
                        <div className="space-y-3">
                            <Field label={`Miqdor (${picked.unit})`}>
                                <Input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
                            </Field>
                            <Button onClick={attach} loading={busy} disabled={!(qtyNum > 0)}>
                                Bog'lash
                            </Button>
                            <Button variant="ghost" onClick={() => setPicked(null)}>
                                Boshqa mahsulot tanlash
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <SearchBar value={query} onChange={setQuery} placeholder="Mahsulot nomi…" delay={0} />
                            {tokens.length === 0 ? (
                                <p className="px-1 text-sm text-slate-500">Mahsulot nomini yozing</p>
                            ) : matches.length === 0 ? (
                                <p className="px-1 text-sm text-slate-500">Topilmadi</p>
                            ) : (
                                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white dark:divide-slate-800 dark:bg-slate-900">
                                    {matches.map((p) => (
                                        <button key={p.id} type="button" onClick={() => pick(p)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50 dark:active:bg-slate-800/60">
                                            <span className="min-w-0 flex-1 text-[15px] leading-snug">{p.name}</span>
                                            <span className="shrink-0 text-xs text-slate-500">{p.unit}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </Sheet>
            )}
        </>
    );
}

/** Global katalog: model'ga bog'langan global mahsulotlar (yangi kompaniyalarga nusxalanganda shu bog'lanishlar ko'chadi). */
function GlobalModelProducts({ model, onChanged }: { model: CarModel; onChanged: () => void }) {
    const stay = useStay();
    const toast = useToast();
    const linked = model.global_products ?? [];
    const [busy, setBusy] = useState(false);
    const [editing, setEditing] = useState<LinkedProduct | null>(null);
    const [adding, setAdding] = useState(false);
    const [query, setQuery] = useState('');
    const [picked, setPicked] = useState<WorkshopProduct | null>(null);
    const [qty, setQty] = useState('');
    const found = usePage<{ products: Paged<WorkshopProduct> }>(adding && query.trim() ? route('global-products.index') : null, { search: query.trim() });
    const linkedIds = new Set(linked.map((p) => p.id));
    const matches = (found.data?.products.data ?? []).filter((p) => !linkedIds.has(p.id));
    const qtyNum = Number(qty.replace(',', '.'));

    const run = async (method: 'post' | 'put' | 'delete', url: string, data?: unknown) => {
        setBusy(true);
        const res = await send(method, url, data);
        setBusy(false);
        if (!res.ok) {
            haptic('error');
            toast.show(res.flash?.error ?? Object.values(res.errors)[0] ?? 'Xatolik', 'error');
            return false;
        }
        stay(res);
        onChanged();
        return true;
    };

    const saveQty = async () => {
        if (editing && qtyNum > 0 && (await run('put', route('global-products.car-models.update', [editing.id, model.id]), { quantity: qtyNum }))) setEditing(null);
    };
    const detach = async () => {
        if (editing && (await confirmAsk(`${editing.name} mashinadan uzilsinmi?`)) && (await run('delete', route('global-products.car-models.destroy', [editing.id, model.id])))) setEditing(null);
    };
    const attach = async () => {
        if (picked && qtyNum > 0 && (await run('post', route('global-products.car-models.attach', picked.id), { car_model_id: model.id, quantity: qtyNum }))) setAdding(false);
    };

    return (
        <>
            <Section
                title={`Global mahsulotlar (${linked.length})`}
                action={
                    <button type="button" className="text-sm font-semibold text-amber-600" onClick={() => (setAdding(true), setPicked(null), setQuery(''))}>
                        + Qo'shish
                    </button>
                }
            >
                {linked.length === 0 && <Row title="Hali global mahsulot bog'lanmagan" />}
                {linked.map((p) => (
                    <button key={p.id} type="button" onClick={() => (setEditing(p), setQty(str(Number(p.pivot.quantity))))} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50 dark:active:bg-slate-800/60">
                        <span className="min-w-0 flex-1 text-[15px] leading-snug">{p.name}</span>
                        <span className="shrink-0 rounded-lg bg-sky-50 px-2 py-1 text-sm font-semibold text-sky-700 [font-variant-numeric:tabular-nums] dark:bg-sky-950 dark:text-sky-300">
                            {Number(p.pivot.quantity)} {p.unit}
                        </span>
                    </button>
                ))}
            </Section>

            {editing && (
                <Sheet open onClose={() => setEditing(null)} title={editing.name}>
                    <div className="space-y-3">
                        <Field label={`Miqdor (${editing.unit})`}>
                            <Input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
                        </Field>
                        <Button onClick={saveQty} loading={busy} disabled={!(qtyNum > 0)}>
                            Saqlash
                        </Button>
                        <Button variant="danger" onClick={detach} disabled={busy}>
                            Mashinadan uzish
                        </Button>
                    </div>
                </Sheet>
            )}

            {adding && (
                <Sheet open onClose={() => setAdding(false)} title={picked ? picked.name : "Global mahsulot qo'shish"}>
                    {picked ? (
                        <div className="space-y-3">
                            <Field label={`Miqdor (${picked.unit})`}>
                                <Input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
                            </Field>
                            <Button onClick={attach} loading={busy} disabled={!(qtyNum > 0)}>
                                Bog'lash
                            </Button>
                            <Button variant="ghost" onClick={() => setPicked(null)}>
                                Boshqa mahsulot tanlash
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <SearchBar value={query} onChange={setQuery} placeholder="Mahsulot nomi yoki artikul…" />
                            {!query.trim() ? (
                                <p className="px-1 text-sm text-slate-500">Mahsulot nomini yozing</p>
                            ) : found.loading ? (
                                <p className="px-1 text-sm text-slate-500">Qidirilmoqda…</p>
                            ) : matches.length === 0 ? (
                                <p className="px-1 text-sm text-slate-500">Topilmadi</p>
                            ) : (
                                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white dark:divide-slate-800 dark:bg-slate-900">
                                    {matches.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => (setPicked(p), setQty(p.unit === 'litr' && model.oil_capacity_liters ? str(Number(model.oil_capacity_liters)) : '1'))}
                                            className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50 dark:active:bg-slate-800/60"
                                        >
                                            <span className="min-w-0 flex-1 text-[15px] leading-snug">{p.name}</span>
                                            <span className="shrink-0 text-xs text-slate-500">{p.unit}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </Sheet>
            )}
        </>
    );
}
