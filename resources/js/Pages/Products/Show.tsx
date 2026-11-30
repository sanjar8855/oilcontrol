import { Link, router } from '@inertiajs/react';
import { Layers, PackagePlus, Pencil } from 'lucide-react';
import { Alert, Badge, Card, CardHeader, cx, DescriptionList, EmptyState, LinkButton, PageHeader, Table, Td, Th } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatDateTime, formatMoney, formatNumber, formatQty, num } from '@/lib/format';
import type { Num, Product } from '@/types';

interface CarModel {
    id: number;
    name: string;
    car_make_id: number;
    pivot?: { quantity: Num };
}

interface Transaction {
    id: number;
    type: 'in' | 'out' | 'adjustment';
    quantity: Num;
    quantity_before: Num;
    quantity_after: Num;
    total_price: Num | null;
    reason: string | null;
    transaction_date: string;
}

interface Batch {
    id: number;
    quantity: Num;
    remaining_quantity: Num;
    unit_cost_uzs: Num | null;
    unit_cost_usd: Num | null;
    currency: string;
    notes: string | null;
    created_at: string;
}

interface Props {
    product: Product & { car_models: CarModel[]; inventory_transactions: Transaction[] };
    carMakes: { id: number; name: string; car_models: CarModel[] }[];
    canManageCarMakes: boolean;
    fifoBatches: Batch[];
    [key: string]: unknown;
}

const TX_LABEL = { in: ['Kirim', 'emerald'], out: ['Chiqim', 'red'], adjustment: ['Tuzatish', 'sky'] } as const;

export default function ProductsShow({ product, carMakes, canManageCarMakes, fifoBatches }: Props) {
    const stock = num(product.stock_quantity);
    const low = product.track_inventory && stock <= num(product.min_stock_level);
    const linkedIds = new Set(product.car_models.map((m) => m.id));
    const inherited = !!product.global_product_id;
    const batchValue = fifoBatches.reduce((sum, b) => sum + num(b.remaining_quantity) * num(b.unit_cost_uzs), 0);

    const toggleModel = (model: CarModel, checked: boolean) => {
        if (!canManageCarMakes || inherited) return;
        if (checked) {
            router.post(route('car-makes.models.products.attach', model.id), { product_id: product.id, quantity: 1 }, { preserveScroll: true });
        } else {
            router.delete(route('car-makes.models.products.detach', [model.id, product.id]), { preserveScroll: true });
        }
    };

    return (
        <AppLayout title={product.name}>
            <PageHeader
                title={product.name}
                description={product.category?.name}
                back={route('products.index')}
                actions={
                    <>
                        <LinkButton href={route('products.edit', product.id)} icon={<Pencil className="size-4" />}>
                            Tahrirlash
                        </LinkButton>
                        <LinkButton href={route('products.adjust-stock', product.id)} variant="primary" icon={<PackagePlus className="size-4" />}>
                            Kirim / chiqim
                        </LinkButton>
                    </>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Card className="p-4">
                    <div className="text-xs text-slate-500">Qoldiq</div>
                    <div className={cx('mt-1 font-mono text-2xl font-bold', stock <= 0 ? 'text-red-600' : low ? 'text-amber-600' : '')}>{formatQty(stock, product.unit)}</div>
                    <div className="mt-1 text-xs text-slate-500">Minimal: {formatQty(product.min_stock_level, product.unit)}</div>
                </Card>
                <Card className="p-4">
                    <div className="text-xs text-slate-500">Kirim narxi (FIFO o'rtacha)</div>
                    <div className="mt-1 font-mono text-2xl font-bold">{formatMoney(product.purchase_price_uzs ?? product.purchase_price)}</div>
                    <div className="mt-1 text-xs text-slate-500">Ombordagi qiymat: {formatMoney(batchValue || stock * num(product.purchase_price_uzs ?? product.purchase_price))}</div>
                </Card>
                <Card className="p-4">
                    <div className="text-xs text-slate-500">Sotuv narxi</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-emerald-600">{formatMoney(product.selling_price_uzs ?? product.selling_price)}</div>
                    {product.currency === 'USD' && (
                        <div className="mt-1 text-xs text-slate-500">
                            ${formatNumber(product.selling_price_usd, 2)} · kurs {formatNumber(product.exchange_rate)}
                        </div>
                    )}
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader
                            title={
                                <span className="flex items-center gap-2">
                                    <Layers className="size-4 text-amber-500" /> FIFO partiyalar
                                </span>
                            }
                            description="Sotuvda eng eski partiya birinchi chiqadi — tannarx shu narxlar bo'yicha hisoblanadi"
                        />
                        {fifoBatches.length === 0 ? (
                            <EmptyState title="Ochiq partiya yo'q" description="Kirim qilinganda bu yerda partiyalar paydo bo'ladi." />
                        ) : (
                            <Table className="text-xs">
                                <thead>
                                    <tr>
                                        <Th>#</Th>
                                        <Th>Kirim sanasi</Th>
                                        <Th align="right">Kirim</Th>
                                        <Th align="right">Qolgan</Th>
                                        <Th align="right">Birlik narxi</Th>
                                        <Th>Izoh</Th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {fifoBatches.map((batch, index) => (
                                        <tr key={batch.id}>
                                            <Td>{index === 0 ? <Badge tone="amber">Navbatda</Badge> : <span className="font-mono text-slate-400">{index + 1}</span>}</Td>
                                            <Td className="whitespace-nowrap">{formatDateTime(batch.created_at)}</Td>
                                            <Td align="right" className="font-mono">
                                                {formatQty(batch.quantity, product.unit)}
                                            </Td>
                                            <Td align="right" className="font-mono font-bold">
                                                {formatQty(batch.remaining_quantity, product.unit)}
                                            </Td>
                                            <Td align="right" className="font-mono">
                                                {batch.currency === 'USD' ? `$${formatNumber(batch.unit_cost_usd, 2)}` : formatMoney(batch.unit_cost_uzs)}
                                            </Td>
                                            <Td className="max-w-48 truncate text-slate-500">{batch.notes ?? '—'}</Td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </Card>

                    <Card>
                        <CardHeader title="Oxirgi ombor harakatlari" />
                        {product.inventory_transactions.length === 0 ? (
                            <EmptyState title="Harakatlar yo'q" />
                        ) : (
                            <Table className="text-xs">
                                <thead>
                                    <tr>
                                        <Th>Sana</Th>
                                        <Th>Turi</Th>
                                        <Th align="right">Miqdor</Th>
                                        <Th align="right">Qoldiq</Th>
                                        <Th align="right">Summa</Th>
                                        <Th>Sabab</Th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {product.inventory_transactions.map((tx) => {
                                        const [label, tone] = TX_LABEL[tx.type] ?? [tx.type, 'slate'];
                                        const qty = num(tx.quantity);
                                        return (
                                            <tr key={tx.id}>
                                                <Td className="whitespace-nowrap">{formatDate(tx.transaction_date)}</Td>
                                                <Td>
                                                    <Badge tone={tone}>{label}</Badge>
                                                </Td>
                                                <Td align="right" className={cx('font-mono font-bold', qty >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                                                    {qty > 0 ? '+' : ''}
                                                    {formatNumber(qty, 2)}
                                                </Td>
                                                <Td align="right" className="font-mono whitespace-nowrap text-slate-500">
                                                    {formatNumber(tx.quantity_before, 2)} → {formatNumber(tx.quantity_after, 2)}
                                                </Td>
                                                <Td align="right" className="font-mono">
                                                    {tx.total_price ? formatMoney(tx.total_price) : '—'}
                                                </Td>
                                                <Td className="text-slate-500">{tx.reason ?? '—'}</Td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </Table>
                        )}
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Ma'lumotlar" />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    ['Kategoriya', product.category?.name ?? '—'],
                                    [
                                        "Ta'minotchi",
                                        product.supplier ? (
                                            <Link href={route('suppliers.show', product.supplier.id)} className="text-amber-600 hover:underline">
                                                {product.supplier.name}
                                            </Link>
                                        ) : (
                                            '—'
                                        ),
                                    ],
                                    ['Artikul', <span className="font-mono">{product.sku || '—'}</span>],
                                    ['Shtrix-kod', <span className="font-mono">{product.barcode || '—'}</span>],
                                    ['Birlik', product.unit],
                                    ['Holat', product.is_active ? <Badge tone="emerald">Faol</Badge> : <Badge>Nofaol</Badge>],
                                    ...(product.is_consignment ? ([['Realizatsiya', `${formatNumber(product.consignment_percentage, 2)}%`]] as [string, string][]) : []),
                                ]}
                            />
                            {product.description && <p className="py-3 text-sm text-slate-600 dark:text-slate-400">{product.description}</p>}
                        </div>
                    </Card>

                    <Card>
                        <CardHeader title="Mos avtomobillar" description={inherited ? 'Global katalogdan meros olingan' : undefined} />
                        <div className="space-y-4 p-5">
                            {product.car_models.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                    {product.car_models.map((model) => (
                                        <Badge key={model.id} tone="amber">
                                            {model.name}
                                            {model.pivot?.quantity ? ` · ${formatNumber(model.pivot.quantity, 2)} ${product.unit}` : ''}
                                        </Badge>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-slate-500">Hali bog'lanmagan.</p>
                            )}

                            {inherited ? (
                                <Alert tone="sky">Bu mahsulot global katalogga bog'langan — mos modellar katalog orqali boshqariladi.</Alert>
                            ) : canManageCarMakes && carMakes.length > 0 ? (
                                <div className="max-h-80 space-y-3 overflow-y-auto border-t border-slate-200 pt-4 dark:border-slate-800">
                                    {carMakes.map((make) => (
                                        <div key={make.id}>
                                            <div className="mb-1 text-xs font-bold text-slate-500">{make.name}</div>
                                            <div className="flex flex-wrap gap-x-4 gap-y-1">
                                                {make.car_models.map((model) => (
                                                    <label key={model.id} className="inline-flex items-center gap-1.5 text-xs">
                                                        <input type="checkbox" className="accent-amber-500" checked={linkedIds.has(model.id)} onChange={(e) => toggleModel(model, e.target.checked)} />
                                                        {model.name}
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
