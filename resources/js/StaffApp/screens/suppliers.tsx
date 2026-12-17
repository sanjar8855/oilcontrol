import { Banknote, Pencil, Plus, Trash2, Truck } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatMoney, formatQty, PAYMENT_METHOD_LABELS } from '@/lib/format';
import type { Supplier } from '@/types';
import { str } from '../form';
import { useAction, usePage, usePaged } from '../lib/hooks';
import { useNav } from '../lib/nav';
import { confirmAsk } from '../lib/telegram';
import { Button, Empty, Gate, IconButton, Info, LoadMore, Row, Screen, SearchBar, Section, Stat } from '../ui';
import FormScreen from './FormScreen';

type Balances = { UZS: number; USD: number };
type Paged<T> = { data: T[]; current_page: number; last_page: number; total: number };
type Tx = { id: number; type: string; amount: string; currency: 'UZS' | 'USD'; description: string | null; payment_method: string | null; transaction_date: string };

/** Ta'minotchiga qarzimiz (musbat) yoki oldindan to'langan (manfiy). */
function balanceText(b: Balances) {
    const parts = [];
    if (Math.abs(b.UZS) > 0.009) parts.push(formatMoney(b.UZS));
    if (Math.abs(b.USD) > 0.009) parts.push(formatMoney(b.USD, 'USD'));
    return parts.join(' · ') || '0';
}
const owes = (b: Balances) => b.UZS > 0.009 || b.USD > 0.009;

export function Suppliers() {
    const nav = useNav();
    const [search, setSearch] = useState('');
    const list = usePaged<Supplier & { balances: Balances }, { suppliers: Paged<Supplier & { balances: Balances }> }>(
        route('suppliers.index'),
        search ? { search } : {},
        (p) => p.suppliers,
    );
    const total = list.items.reduce((s, x) => ({ UZS: s.UZS + Math.max(0, x.balances.UZS), USD: s.USD + Math.max(0, x.balances.USD) }), { UZS: 0, USD: 0 });

    return (
        <Screen
            title="Ta'minotchilar"
            action={
                <IconButton onClick={() => nav.push('supplierForm')} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <SearchBar value={search} onChange={setSearch} placeholder="Nomi yoki telefon…" />
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty icon={<Truck className="size-6" />} text="Ta'minotchi yo'q">
                            <Button onClick={() => nav.push('supplierForm')}>Qo'shish</Button>
                        </Empty>
                    ) : (
                        <>
                            {owes(total) && <Stat label="Jami qarzimiz" value={balanceText(total)} tone="red" />}
                            <Section>
                                {list.items.map((s) => (
                                    <Row
                                        key={s.id}
                                        title={s.name}
                                        subtitle={[s.contact_person, s.phone, `${s.products_count ?? 0} mahsulot`].filter(Boolean).join(' · ')}
                                        right={owes(s.balances) ? <span className="text-red-600">{balanceText(s.balances)}</span> : undefined}
                                        onClick={() => nav.push('supplierShow', { id: s.id })}
                                    />
                                ))}
                            </Section>
                        </>
                    )
                }
            </Gate>
            <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
        </Screen>
    );
}

export function SupplierShow({ id }: { id: number }) {
    const nav = useNav();
    const action = useAction();
    const state = usePage<{ supplier: Supplier; balances: Balances; transactions: Paged<Tx>; products: { id: number; name: string; stock_quantity: string; unit: string }[] }>(route('suppliers.show', id));
    const remove = async () => {
        if (await confirmAsk("Ta'minotchini o'chirmoqchimisiz?")) await action('delete', route('suppliers.destroy', id));
    };

    return (
        <Screen
            title="Ta'minotchi"
            action={
                <>
                    <IconButton onClick={() => nav.push('supplierForm', { id })} label="Tahrirlash">
                        <Pencil className="size-5" />
                    </IconButton>
                    <IconButton onClick={remove} label="O'chirish">
                        <Trash2 className="size-5 text-red-500" />
                    </IconButton>
                </>
            }
        >
            <Gate state={state}>
                {({ supplier: s, balances, transactions, products }) => (
                    <>
                        <div className="grid grid-cols-2 gap-3">
                            <Stat label="Qarz (so'm)" value={formatMoney(balances.UZS)} tone={balances.UZS > 0 ? 'red' : 'emerald'} />
                            <Stat label="Qarz ($)" value={formatMoney(balances.USD, 'USD')} tone={balances.USD > 0 ? 'red' : 'emerald'} />
                        </div>
                        <Button icon={<Banknote className="size-5" />} onClick={() => nav.push('supplierPayment', { id })}>
                            To'lov qilish
                        </Button>
                        <Section>
                            <Info
                                items={[
                                    ['Nomi', s.name],
                                    ['Kontakt', s.contact_person],
                                    ['Telefon', s.phone ? <a href={`tel:${s.phone}`} className="text-amber-600">{s.phone}</a> : null],
                                    ['Manzil', s.address],
                                    ['Izoh', s.notes],
                                    ['Holat', s.is_active ? 'Faol' : 'Nofaol'],
                                ]}
                            />
                        </Section>
                        {transactions.data.length > 0 && (
                            <Section title="Harakatlar">
                                {transactions.data.map((t) => (
                                    <Row
                                        key={t.id}
                                        title={t.type === 'purchase' ? 'Xarid' : "To'lov"}
                                        subtitle={[formatDate(t.transaction_date), t.payment_method ? PAYMENT_METHOD_LABELS[t.payment_method] ?? t.payment_method : null, t.description].filter(Boolean).join(' · ')}
                                        right={<span className={t.type === 'purchase' ? 'text-red-600' : 'text-emerald-600'}>{(t.type === 'purchase' ? '+' : '−') + formatMoney(t.amount, t.currency)}</span>}
                                    />
                                ))}
                            </Section>
                        )}
                        {products.length > 0 && (
                            <Section title="Mahsulotlari">
                                {products.map((p) => (
                                    <Row key={p.id} title={p.name} right={formatQty(p.stock_quantity, p.unit)} onClick={() => nav.push('productShow', { id: p.id })} />
                                ))}
                            </Section>
                        )}
                    </>
                )}
            </Gate>
        </Screen>
    );
}

export function SupplierForm({ id }: { id?: number }) {
    return (
        <FormScreen<Record<string, unknown>, { supplier?: Supplier }>
            title={id ? "Ta'minotchini tahrirlash" : "Yangi ta'minotchi"}
            load={id ? route('suppliers.edit', id) : null}
            method={id ? 'put' : 'post'}
            url={id ? route('suppliers.update', id) : route('suppliers.store')}
            initial={(p) => ({
                name: str(p.supplier?.name),
                contact_person: str(p.supplier?.contact_person),
                phone: str(p.supplier?.phone),
                address: str(p.supplier?.address),
                notes: str(p.supplier?.notes),
                is_active: p.supplier?.is_active ?? true,
            })}
            fields={() => [
                { name: 'name', label: 'Nomi', required: true },
                { name: 'contact_person', label: 'Kontakt shaxs' },
                { name: 'phone', label: 'Telefon', type: 'tel' },
                { name: 'address', label: 'Manzil' },
                { name: 'notes', label: 'Izoh', type: 'textarea' },
                { name: 'is_active', label: 'Faol', type: 'toggle' },
            ]}
            payload={(d) => ({ ...d, contact_person: d.contact_person || null, phone: d.phone || null, address: d.address || null, notes: d.notes || null })}
        />
    );
}

export function SupplierPayment({ id }: { id: number }) {
    return (
        <FormScreen<Record<string, unknown>, { balances: Balances }>
            title="Ta'minotchiga to'lov"
            load={route('suppliers.show', id)}
            method="post"
            url={route('suppliers.payments.store', id)}
            initial={(p) => ({ amount: p.balances.UZS > 0 ? String(Math.round(p.balances.UZS)) : '', currency: 'UZS', payment_method: 'cash', notes: '' })}
            fields={(p) => [
                { name: 'currency', label: 'Valyuta', type: 'select', options: [['UZS', "So'm"], ['USD', 'Dollar']] },
                { name: 'amount', label: 'Summa', type: 'number', required: true, hint: `Qarz: ${balanceText(p.balances)}` },
                { name: 'payment_method', label: "To'lov usuli", type: 'select', options: Object.entries(PAYMENT_METHOD_LABELS).filter(([m]) => m !== 'cashback') },
                { name: 'notes', label: 'Izoh' },
            ]}
            payload={(d) => ({ ...d, amount: Number(d.amount), notes: d.notes || null })}
        />
    );
}
