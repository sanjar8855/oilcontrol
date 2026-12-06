import { Banknote, Building2, Car, CreditCard, Factory, Globe, KeyRound, Library, LogOut, Monitor, Pencil, Plus, Trash2, UserCircle2, Users, Wallet } from 'lucide-react';
import { useState } from 'react';
import { EMPLOYMENT_LABELS, formatDate, formatMoney, PAYMENT_METHOD_LABELS, ROLE_LABELS, today } from '@/lib/format';
import type { Expense, Salary, User } from '@/types';
import { str } from '../../form';
import { useAction, useAfterSave, useForm, usePage, usePaged, useToast } from '../../lib/hooks';
import { send } from '../../lib/http';
import { useNav } from '../../lib/nav';
import { useCan, useSession } from '../../lib/session';
import { confirmAsk, inTelegram } from '../../lib/telegram';
import { Badge, Button, Empty, Field, Gate, IconButton, Info, Input, LoadMore, Row, Screen, Section, Segmented, Sheet, Stat } from '../../ui';
import FormScreen from '../FormScreen';
import { PAYMENT_METHODS } from '../common';

type Paged<T> = { data: T[]; current_page: number; last_page: number; total: number };

/* ---------- Menyu ---------- */

export function More() {
    const nav = useNav();
    const can = useCan();
    const { session, logout } = useSession();

    const items: [string, string, typeof Users, string][] = [
        ['clients', 'Mijozlar', Users, 'clients.manage'],
        ['vehicles', 'Mashinalar', Car, 'vehicles.manage'],
        ['payments', "To'lovlar va nasiya", CreditCard, 'payments.manage'],
        ['expenses', 'Xarajatlar', Wallet, 'expenses.manage'],
        ['salaries', 'Oylik maoshlar', Banknote, 'salaries.manage'],
        ['users', 'Xodimlar', UserCircle2, 'users.manage'],
        ['branches', 'Filiallar', Building2, 'branches.manage'],
        ['carMakes', 'Mashina modellari', Factory, 'car-makes.manage'],
        ['globalCatalog', 'Global katalog', Library, 'global-products.manage'],
    ];
    const allowed = items.filter(([, , , perm]) => can(perm));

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

/* ---------- Mashina modellari ---------- */

type CarModel = { id: number; car_make_id: number; name: string; oil_capacity_liters: string | null; antifreeze_capacity_min_liters: string | null; antifreeze_capacity_max_liters: string | null };
type CarMake = { id: number; name: string; sort_order: number; car_models: CarModel[] };

export function CarMakes() {
    const state = usePage<{ carMakes: CarMake[] }>(route('car-makes.index'));
    const action = useAction();
    const after = useAfterSave();
    const [edit, setEdit] = useState<{ kind: 'make'; make?: CarMake } | { kind: 'model'; makeId: number; model?: CarModel } | null>(null);
    const form = useForm<Record<string, string>>({});

    const open = (e: NonNullable<typeof edit>) => {
        setEdit(e);
        form.setErrors({});
        form.setData((): Record<string, string> =>
            e.kind === 'make'
                ? { name: e.make?.name ?? '', sort_order: str(e.make?.sort_order) }
                : { name: e.model?.name ?? '', oil_capacity_liters: str(e.model?.oil_capacity_liters), antifreeze_capacity_min_liters: str(e.model?.antifreeze_capacity_min_liters), antifreeze_capacity_max_liters: str(e.model?.antifreeze_capacity_max_liters) },
        );
    };

    const numOrNull = (v: string) => (v === '' ? null : Number(v));
    const save = async () => {
        if (!edit) return;
        const d = form.data;
        let res;
        if (edit.kind === 'make') {
            const payload = { name: d.name, sort_order: numOrNull(d.sort_order) };
            res = edit.make ? await form.submit('put', route('car-makes.update', edit.make.id), payload) : await form.submit('post', route('car-makes.store'), payload);
        } else {
            const payload = { car_make_id: edit.makeId, name: d.name, oil_capacity_liters: numOrNull(d.oil_capacity_liters), antifreeze_capacity_min_liters: numOrNull(d.antifreeze_capacity_min_liters), antifreeze_capacity_max_liters: numOrNull(d.antifreeze_capacity_max_liters) };
            res = edit.model ? await form.submit('put', route('car-makes.models.update', edit.model.id), payload) : await form.submit('post', route('car-makes.models.store'), payload);
        }
        if (after(res, 'stay')) {
            setEdit(null);
            state.reload();
        }
    };
    const remove = async () => {
        if (!edit || !(await confirmAsk("O'chirmoqchimisiz?"))) return;
        if (edit.kind === 'make' && edit.make) await action('delete', route('car-makes.destroy', edit.make.id), undefined, 'stay');
        if (edit.kind === 'model' && edit.model) await action('delete', route('car-makes.models.destroy', edit.model.id), undefined, 'stay');
        setEdit(null);
        state.reload();
    };

    return (
        <Screen
            title="Mashina modellari"
            action={
                <IconButton onClick={() => open({ kind: 'make' })} label="Marka qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <Gate state={state}>
                {({ carMakes }) =>
                    carMakes.map((m) => (
                        <Section
                            key={m.id}
                            title={
                                <button type="button" onClick={() => open({ kind: 'make', make: m })} className="uppercase">
                                    {m.name} ✎
                                </button>
                            }
                            action={
                                <button type="button" className="text-sm font-semibold text-amber-600" onClick={() => open({ kind: 'model', makeId: m.id })}>
                                    + Model
                                </button>
                            }
                        >
                            {m.car_models.length === 0 && <Row title="Model yo'q" />}
                            {m.car_models.map((cm) => (
                                <Row key={cm.id} title={cm.name} subtitle={cm.oil_capacity_liters ? `Moy: ${Number(cm.oil_capacity_liters)} L` : undefined} onClick={() => open({ kind: 'model', makeId: m.id, model: cm })} />
                            ))}
                        </Section>
                    ))
                }
            </Gate>
            {edit && (
                <Sheet open onClose={() => setEdit(null)} title={edit.kind === 'make' ? (edit.make ? 'Marka' : 'Yangi marka') : edit.model ? 'Model' : 'Yangi model'}>
                    <div className="space-y-3">
                        <Field label="Nomi" error={form.errors.name}>
                            <Input value={form.data.name ?? ''} onChange={(e) => form.set('name', e.target.value)} />
                        </Field>
                        {edit.kind === 'make' ? (
                            <Field label="Tartib raqami" error={form.errors.sort_order}>
                                <Input inputMode="numeric" value={form.data.sort_order ?? ''} onChange={(e) => form.set('sort_order', e.target.value)} />
                            </Field>
                        ) : (
                            <>
                                <Field label="Moy hajmi (L)" error={form.errors.oil_capacity_liters}>
                                    <Input inputMode="decimal" value={form.data.oil_capacity_liters ?? ''} onChange={(e) => form.set('oil_capacity_liters', e.target.value)} />
                                </Field>
                                <div className="grid grid-cols-2 gap-3">
                                    <Field label="Antifriz min (L)">
                                        <Input inputMode="decimal" value={form.data.antifreeze_capacity_min_liters ?? ''} onChange={(e) => form.set('antifreeze_capacity_min_liters', e.target.value)} />
                                    </Field>
                                    <Field label="Antifriz max (L)">
                                        <Input inputMode="decimal" value={form.data.antifreeze_capacity_max_liters ?? ''} onChange={(e) => form.set('antifreeze_capacity_max_liters', e.target.value)} />
                                    </Field>
                                </div>
                            </>
                        )}
                        <Button onClick={save} loading={form.processing}>
                            Saqlash
                        </Button>
                        {(edit.kind === 'make' ? edit.make : edit.model) && (
                            <Button variant="danger" onClick={remove}>
                                O'chirish
                            </Button>
                        )}
                    </div>
                </Sheet>
            )}
        </Screen>
    );
}
