import { Link, router } from '@inertiajs/react';
import { Car, Check, Copy, Link2Off, Pencil, Plus, QrCode as QrIcon, RefreshCw, Send } from 'lucide-react';
import { useState } from 'react';
import QrCode from '@/Components/QrCode';
import { Alert, Badge, Button, Card, CardHeader, DescriptionList, EmptyState, LinkButton, Modal, PageHeader } from '@/Components/ui';
import { PlateBadge } from '@/Components/VehicleSearchHero';
import AppLayout from '@/Layouts/AppLayout';
import { formatDate, formatDateTime, formatKm, formatMoney, num } from '@/lib/format';
import type { Client, Vehicle } from '@/types';

const vehicleDebt = (vehicle: Vehicle) => (vehicle.service_logs ?? []).reduce((sum, log) => sum + num(log.remaining_amount), 0);

export default function ClientsShow({ client, telegramBotUsername }: { client: Client; telegramBotUsername: string | null }) {
    const [connectOpen, setConnectOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const vehicles = client.vehicles ?? [];
    const totalDebt = vehicles.reduce((sum, vehicle) => sum + vehicleDebt(vehicle), 0);
    const deepLink = telegramBotUsername && client.telegram_link_token ? `https://t.me/${telegramBotUsername}?start=${client.telegram_link_token}` : null;

    const copyLink = async () => {
        if (!deepLink) return;
        await navigator.clipboard.writeText(deepLink);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    };

    const unlink = () => {
        if (window.confirm("Telegram bog'lanishini uzishga ishonchingiz komilmi?")) {
            router.post(route('clients.telegram-unlink', client.id), {}, { preserveScroll: true });
        }
    };

    return (
        <AppLayout title={client.name}>
            <PageHeader
                title={
                    <span className="flex flex-wrap items-center gap-3">
                        {client.name}
                        {totalDebt > 0 && <Badge tone="red">Qarzdor: {formatMoney(totalDebt)}</Badge>}
                    </span>
                }
                description={client.phone}
                back={route('clients.index')}
                actions={
                    <LinkButton href={route('clients.edit', client.id)} icon={<Pencil className="size-4" />}>
                        Tahrirlash
                    </LinkButton>
                }
            />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Mijoz ma'lumotlari" />
                        <div className="px-5 py-2">
                            <DescriptionList
                                items={[
                                    ['Ism', client.name],
                                    ['Telefon', <span className="font-mono">{client.phone}</span>],
                                    ['Email', client.email || '—'],
                                    ['Qo\'shilgan', formatDate(client.created_at)],
                                    ...(client.notes ? ([['Izoh', client.notes]] as [string, string][]) : []),
                                ]}
                            />
                        </div>
                    </Card>

                    <Card>
                        <CardHeader
                            title={
                                <span className="flex items-center gap-2">
                                    <Send className="size-4 text-sky-500" /> Telegram bot
                                </span>
                            }
                        />
                        <div className="space-y-3 p-5">
                            {client.telegram_id ? (
                                <>
                                    <Alert tone="emerald">
                                        Mijoz botga ulangan{client.telegram_linked_at ? ` (${formatDateTime(client.telegram_linked_at)})` : ''}. Eslatmalar va elektron cheklar avtomatik
                                        yuboriladi.
                                    </Alert>
                                    <Button variant="secondary" size="sm" icon={<Link2Off className="size-3.5" />} onClick={unlink}>
                                        Bog'lanishni uzish
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">
                                        Mijoz hali botga ulanmagan. QR-kodni ko'rsating yoki havolani yuboring — mijoz <b>Start</b> bosishi bilan ulanadi.
                                    </p>
                                    <Button size="sm" icon={<QrIcon className="size-3.5" />} onClick={() => setConnectOpen(true)}>
                                        Botga ulash
                                    </Button>
                                </>
                            )}
                        </div>
                    </Card>
                </div>

                <Card className="lg:col-span-2">
                    <CardHeader
                        title={`Avtomobillar (${vehicles.length})`}
                        actions={
                            <LinkButton href={route('vehicles.create', { client_id: client.id })} variant="primary" size="sm" icon={<Plus className="size-3.5" />}>
                                Avtomobil qo'shish
                            </LinkButton>
                        }
                    />
                    {vehicles.length === 0 ? (
                        <EmptyState icon={<Car className="size-6" />} title="Avtomobil qo'shilmagan" />
                    ) : (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {vehicles.map((vehicle) => {
                                const logs = [...(vehicle.service_logs ?? [])].sort((a, b) => b.service_date.localeCompare(a.service_date));
                                const last = logs[0];
                                const debt = vehicleDebt(vehicle);
                                return (
                                    <li key={vehicle.id}>
                                        <Link href={route('vehicles.show', vehicle.id)} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                            <div className="flex items-center gap-3">
                                                <PlateBadge plate={vehicle.plate_number} />
                                                <div>
                                                    <div className="font-semibold text-slate-900 dark:text-white">
                                                        {vehicle.make} {vehicle.model} {vehicle.year ? `· ${vehicle.year}` : ''}
                                                    </div>
                                                    <div className="text-xs text-slate-500">
                                                        {last ? `Oxirgi servis: ${formatDate(last.service_date)} · ${formatKm(last.odometer_reading)}` : 'Hali servis qilinmagan'}
                                                        {` · ${logs.length} ta tashrif`}
                                                    </div>
                                                </div>
                                            </div>
                                            {debt > 0 && <Badge tone="red">Qarz: {formatMoney(debt)}</Badge>}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Card>
            </div>

            <Modal open={connectOpen} onClose={() => setConnectOpen(false)} title="Mijozni Telegram botga ulash" size="sm">
                {!deepLink ? (
                    <Alert tone="red">Telegram bot sozlanmagan (TELEGRAM_BOT_USERNAME). Administratorga murojaat qiling.</Alert>
                ) : (
                    <div className="flex flex-col items-center gap-4 text-center">
                        <QrCode value={deepLink} />
                        <p className="text-xs text-slate-500">Mijoz telefon kamerasi bilan QR-kodni skanerlaydi yoki quyidagi havolani ochadi.</p>
                        <div className="flex w-full items-center gap-2">
                            <input readOnly value={deepLink} className="h-9 min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950" />
                            <Button size="sm" variant={copied ? 'success' : 'dark'} onClick={copyLink} icon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}>
                                {copied ? 'Nusxalandi' : 'Nusxalash'}
                            </Button>
                        </div>
                        <button
                            type="button"
                            onClick={() => router.post(route('clients.telegram-regenerate-link', client.id), {}, { preserveScroll: true })}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800"
                        >
                            <RefreshCw className="size-3.5" /> Yangi havola yaratish (eskisi ishlamay qoladi)
                        </button>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
