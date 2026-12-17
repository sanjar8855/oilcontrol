import { Car, Check, Copy, Pencil, Plus, RefreshCw, Send, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import QrCode from '@/Components/QrCode';
import { formatDate, formatMoney, num } from '@/lib/format';
import type { Client, ServiceLog } from '@/types';
import { str } from '../../form';
import { useAction, usePage, usePaged, useToast } from '../../lib/hooks';
import { useNav } from '../../lib/nav';
import { useCan } from '../../lib/session';
import { confirmAsk, tg } from '../../lib/telegram';
import { Badge, Button, Empty, Gate, IconButton, Info, LoadMore, Row, Screen, SearchBar, Section } from '../../ui';
import FormScreen from '../FormScreen';
import { ServiceRow } from '../service/ServiceHome';

const RECENT_SERVICES_STEP = 5;

type ClientRow = Client & { debt_total?: number | string | null };

export function Clients() {
    const nav = useNav();
    const [search, setSearch] = useState('');
    const list = usePaged<ClientRow, { clients: { data: ClientRow[]; current_page: number; last_page: number; total: number }; telegramStats: { total: number; linked: number; percent: number } }>(
        route('clients.index'),
        search ? { search } : {},
        (p) => p.clients,
    );
    return (
        <Screen
            title="Mijozlar"
            subtitle={list.state.data ? `Telegram'ga ulangan: ${list.state.data.telegramStats.linked} / ${list.state.data.telegramStats.total}` : undefined}
            action={
                <IconButton onClick={() => nav.push('quickClient')} label="Qo'shish">
                    <Plus className="size-5" />
                </IconButton>
            }
        >
            <SearchBar value={search} onChange={setSearch} placeholder="Ism, telefon yoki raqam…" />
            <Gate state={list.state}>
                {() =>
                    list.items.length === 0 ? (
                        <Empty icon={<Users className="size-6" />} text="Mijoz topilmadi" />
                    ) : (
                        <Section>
                            {list.items.map((c) => (
                                <Row
                                    key={c.id}
                                    title={c.name}
                                    subtitle={`${c.phone} · ${c.vehicles_count ?? 0} ta mashina`}
                                    right={num(c.debt_total) > 0 ? <span className="text-red-600">{formatMoney(c.debt_total)}</span> : undefined}
                                    rightSub={c.telegram_id ? <Badge tone="sky">Telegram</Badge> : undefined}
                                    onClick={() => nav.push('clientShow', { id: c.id })}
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

export function ClientShow({ id }: { id: number }) {
    const nav = useNav();
    const can = useCan();
    const action = useAction();
    const toast = useToast();
    const [copied, setCopied] = useState(false);
    const [servicesShown, setServicesShown] = useState(RECENT_SERVICES_STEP);
    const state = usePage<{ client: Client; telegramBotUsername: string | null }>(route('clients.show', id));

    const copyLink = async (link: string) => {
        try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.show("Nusxalab bo'lmadi", 'error');
        }
    };
    const regenerate = async () => {
        if (await confirmAsk('Yangi havola yaratilsinmi? Eski QR/havola ishlamay qoladi.')) {
            await action('post', route('clients.telegram-regenerate-link', id), undefined, 'stay');
            state.reload();
        }
    };

    const remove = async () => {
        if (await confirmAsk("Mijozni barcha mashinalari bilan o'chirmoqchimisiz?")) await action('delete', route('clients.destroy', id));
    };
    const unlink = async () => {
        if (await confirmAsk("Telegram bog'lanishini uzmoqchimisiz?")) {
            await action('post', route('clients.telegram-unlink', id), undefined, 'stay');
            state.reload();
        }
    };

    return (
        <Screen
            title="Mijoz"
            action={
                <>
                    <IconButton onClick={() => nav.push('clientForm', { id })} label="Tahrirlash">
                        <Pencil className="size-5" />
                    </IconButton>
                    <IconButton onClick={remove} label="O'chirish">
                        <Trash2 className="size-5 text-red-500" />
                    </IconButton>
                </>
            }
        >
            <Gate state={state}>
                {({ client: c, telegramBotUsername }) => {
                    const link = telegramBotUsername && c.telegram_link_token ? `https://t.me/${telegramBotUsername}?start=${c.telegram_link_token}` : null;
                    // Barcha mashinalarning servislari — eng yangisi birinchi
                    const services: ServiceLog[] = (c.vehicles ?? [])
                        .flatMap((v) => (v.service_logs ?? []).map((s) => ({ ...s, vehicle: { ...v, service_logs: undefined } })))
                        .sort((a, b) => String(b.service_date).localeCompare(String(a.service_date)) || Number(b.id) - Number(a.id));
                    return (
                        <>
                            <Section>
                                <Info
                                    items={[
                                        ['Ism', c.name],
                                        ['Telefon', <a href={`tel:${c.phone}`} className="text-amber-600">{c.phone}</a>],
                                        ['Email', c.email],
                                        ['Telegram', c.telegram_id ? `ulangan (${formatDate(c.telegram_linked_at)})` : 'ulanmagan'],
                                        ['Izoh', c.notes],
                                    ]}
                                />
                            </Section>

                            {c.telegram_id ? (
                                <Button variant="secondary" onClick={unlink}>
                                    Telegram'dan uzish
                                </Button>
                            ) : (
                                link && (
                                    <Section title="Telegram botga ulash">
                                        <div className="flex flex-col items-center gap-3 p-4 text-center">
                                            <QrCode value={link} size={220} />
                                            <p className="text-xs text-slate-500">Mijoz telefon kamerasi bilan QR-kodni skanerlaydi va Start bosadi — avtomatik ulanadi.</p>
                                            <div className="grid w-full gap-2">
                                                <Button
                                                    variant="secondary"
                                                    icon={<Send className="size-4" />}
                                                    onClick={() => {
                                                        const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Servis eslatmalarini olish uchun bosing')}`;
                                                        // Brauzer/PWA'da ham Telegram'ning ulashish oynasi ochiladi
                                                        if (tg?.openLink) tg.openLink(share);
                                                        else window.open(share, '_blank');
                                                    }}
                                                >
                                                    Havolani mijozga yuborish
                                                </Button>
                                                <Button variant="ghost" icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />} onClick={() => copyLink(link)}>
                                                    {copied ? 'Nusxalandi' : 'Havolani nusxalash'}
                                                </Button>
                                            </div>
                                            <button type="button" onClick={regenerate} className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                                                <RefreshCw className="size-3.5" /> Yangi havola yaratish
                                            </button>
                                        </div>
                                    </Section>
                                )
                            )}

                            <Section
                                title="Mashinalar"
                                action={
                                    <button type="button" className="text-sm font-semibold text-amber-600" onClick={() => nav.push('vehicleForm', { clientId: c.id })}>
                                        + Qo'shish
                                    </button>
                                }
                            >
                                {(c.vehicles ?? []).length === 0 && <Row title="Mashina yo'q" />}
                                {(c.vehicles ?? []).map((v) => (
                                    <div key={v.id} className="flex items-center gap-2 pr-3">
                                        <button
                                            type="button"
                                            onClick={() => nav.push('vehicleShow', { id: v.id })}
                                            className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left active:bg-slate-50 dark:active:bg-slate-800/60"
                                        >
                                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                <Car className="size-4" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-[15px] font-medium">{`${v.make} ${v.model ?? ''}`}</span>
                                                <span className="block truncate text-xs text-slate-500">
                                                    {[v.plate_number, `${v.service_logs?.length ?? 0} servis`].filter(Boolean).join(' · ')}
                                                </span>
                                            </span>
                                        </button>
                                        {can('service-logs.manage') && (
                                            <button
                                                type="button"
                                                onClick={() => nav.push('newService', { vehicleId: v.id })}
                                                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 active:scale-95"
                                            >
                                                <Plus className="size-4" /> Servis
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </Section>

                            <Section title="So'nggi servislar">
                                {services.length === 0 && <Row title="Servis yo'q" />}
                                {services.slice(0, servicesShown).map((s) => (
                                    <ServiceRow key={s.id} s={s} onClick={() => nav.push('serviceShow', { id: s.id })} />
                                ))}
                            </Section>
                            {services.length > servicesShown && (
                                <Button variant="ghost" onClick={() => setServicesShown((n) => n + RECENT_SERVICES_STEP * 2)}>
                                    Yana ko'rsatish ({services.length - servicesShown})
                                </Button>
                            )}
                        </>
                    );
                }}
            </Gate>
        </Screen>
    );
}

export function ClientForm({ id }: { id?: number }) {
    return (
        <FormScreen<Record<string, unknown>, { client?: Client }>
            title={id ? 'Mijozni tahrirlash' : 'Yangi mijoz'}
            load={id ? route('clients.edit', id) : null}
            method={id ? 'put' : 'post'}
            url={id ? route('clients.update', id) : route('clients.store')}
            initial={(p) => ({ name: str(p.client?.name), phone: str(p.client?.phone) || '+998', email: str(p.client?.email), notes: str(p.client?.notes) })}
            fields={() => [
                { name: 'name', label: 'Ism', required: true },
                { name: 'phone', label: 'Telefon', type: 'tel', required: true },
                { name: 'email', label: 'Email', type: 'email' },
                { name: 'notes', label: 'Izoh', type: 'textarea' },
            ]}
            payload={(d) => ({ ...d, email: d.email || null, notes: d.notes || null })}
        />
    );
}
