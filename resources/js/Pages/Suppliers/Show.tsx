import { Link, useForm } from '@inertiajs/react';
import { HandCoins, Pencil } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardHeader, DescriptionList, EmptyState, Field, Input, LinkButton, Modal, PageHeader, Pagination, Select, Table, Td, Th, Textarea } from '@/Components/ui';
import SupplierBalances from '@/Components/SupplierBalances';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatMoney, formatQty } from '@/lib/format';
import type { Num, Paginated, Product, Supplier } from '@/types';

interface Tx {
    id: number;
    type: 'purchase' | 'payment';
    amount: Num;
    currency: 'UZS' | 'USD';
    description: string | null;
    payment_method: string | null;
    transaction_date: string;
}

interface Props {
    supplier: Supplier;
    balances: Record<string, number>;
    transactions: Paginated<Tx>;
    products: Product[];
    [key: string]: unknown;
}

export default function SuppliersShow({ supplier, balances, transactions, products }: Props) {
    const [payOpen, setPayOpen] = useState(false);
    const form = useForm({ amount: '', currency: 'UZS', payment_method: 'naqd', notes: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('suppliers.payments.store', supplier.id), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setPayOpen(false);
            },
        });
    };

    return (
        <AppLayout title={supplier.name}>
            <PageHeader
                title={supplier.name}
                description={supplier.contact_person ?? undefined}
                back={route('suppliers.index')}
                actions={
                    <>
                        <LinkButton href={route('suppliers.edit', supplier.id)} icon={<Pencil className="size-4" />}>
                            Tahrirlash
                        </LinkButton>
                        <Button icon={<HandCoins className="size-4" />} onClick={() => setPayOpen(true)}>
                            To'lov qilish
                        </Button>
                    </>
                }
            />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Qarz balansi" description="Ijobiy summa — ustaxona ta'minotchiga qarzdor" />
                        <div className="p-5 text-lg">
                            <SupplierBalances balances={balances} />
                        </div>
                    </Card>
                    <Card>
                        <CardHeader title="Kontakt" />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    ['Telefon', <span className="font-mono">{supplier.phone || '—'}</span>],
                                    ["Mas'ul shaxs", supplier.contact_person || '—'],
                                    ['Manzil', supplier.address || '—'],
                                    ['Holat', supplier.is_active ? <Badge tone="emerald">Faol</Badge> : <Badge>Nofaol</Badge>],
                                    ['Izoh', supplier.notes || '—'],
                                ]}
                            />
                        </div>
                    </Card>
                </div>

                <div className="space-y-6 lg:col-span-2">
                    <Card className="overflow-hidden">
                        <CardHeader title="Hisob-kitoblar tarixi" />
                        {transactions.data.length === 0 ? (
                            <EmptyState title="Hali hisob-kitob yo'q" />
                        ) : (
                            <Table>
                                <thead>
                                    <tr>
                                        <Th>Sana</Th>
                                        <Th>Turi</Th>
                                        <Th align="right">Summa</Th>
                                        <Th>Izoh</Th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transactions.data.map((tx) => (
                                        <tr key={tx.id}>
                                            <Td className="text-xs whitespace-nowrap">{formatDate(tx.transaction_date)}</Td>
                                            <Td>{tx.type === 'purchase' ? <Badge tone="red">Xarid (qarz +)</Badge> : <Badge tone="emerald">To'lov (qarz −)</Badge>}</Td>
                                            <Td align="right" className="font-mono font-bold">
                                                {formatMoney(tx.amount, tx.currency)}
                                            </Td>
                                            <Td className="text-xs text-slate-500">
                                                {tx.description || '—'}
                                                {tx.payment_method && ` · ${tx.payment_method}`}
                                            </Td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                        <Pagination links={transactions.links} />
                    </Card>

                    <Card className="overflow-hidden">
                        <CardHeader title={`Mahsulotlar (${products.length})`} />
                        {products.length === 0 ? (
                            <EmptyState title="Bu ta'minotchiga bog'langan mahsulot yo'q" />
                        ) : (
                            <Table>
                                <thead>
                                    <tr>
                                        <Th>Nomi</Th>
                                        <Th>Kategoriya</Th>
                                        <Th align="right">Qoldiq</Th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map((product) => (
                                        <tr key={product.id}>
                                            <Td>
                                                <Link href={route('products.show', product.id)} className="font-medium hover:text-amber-600">
                                                    {product.name}
                                                </Link>
                                            </Td>
                                            <Td className="text-xs">{product.category?.name ?? '—'}</Td>
                                            <Td align="right" className="font-mono">
                                                {formatQty(product.stock_quantity, product.unit)}
                                            </Td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </Card>
                </div>
            </div>

            <Modal
                open={payOpen}
                onClose={() => setPayOpen(false)}
                title={`${supplier.name} ga to'lov`}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setPayOpen(false)}>
                            Bekor qilish
                        </Button>
                        <Button type="submit" form="supplier-payment" loading={form.processing}>
                            Saqlash
                        </Button>
                    </>
                }
            >
                <form id="supplier-payment" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                    <Field label="Summa" error={form.errors.amount} required>
                        <Input type="number" min={0.01} step="0.01" value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} className="font-mono" required autoFocus />
                    </Field>
                    <Field label="Valyuta" error={form.errors.currency}>
                        <Select value={form.data.currency} onChange={(e) => form.setData('currency', e.target.value)}>
                            <option value="UZS">So'm (UZS)</option>
                            <option value="USD">Dollar (USD)</option>
                        </Select>
                    </Field>
                    <Field label="To'lov usuli" error={form.errors.payment_method} className="sm:col-span-2">
                        <Select value={form.data.payment_method} onChange={(e) => form.setData('payment_method', e.target.value)}>
                            <option value="naqd">Naqd</option>
                            <option value="karta">Karta</option>
                            <option value="bank">Bank o'tkazmasi</option>
                            <option value="click">Click</option>
                            <option value="payme">Payme</option>
                        </Select>
                    </Field>
                    <Field label="Izoh" error={form.errors.notes} className="sm:col-span-2">
                        <Textarea value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} rows={2} />
                    </Field>
                </form>
            </Modal>
        </AppLayout>
    );
}
