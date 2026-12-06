import { Car, Pencil, Plus, Send, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatMoney, num } from '@/lib/format';
import type { Client } from '@/types';
import { str } from '../../form';
import { useAction, usePage, usePaged } from '../../lib/hooks';
import { useNav } from '../../lib/nav';
import { confirmAsk, tg } from '../../lib/telegram';
import { Badge, Button, Empty, Gate, IconButton, Info, LoadMore, Row, Screen, SearchBar, Section } from '../../ui';
import FormScreen from '../FormScreen';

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
    const action = useAction();
    const state = usePage<{ client: Client; telegramBotUsername: string | null }>(route('clients.show', id));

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
                                        Mijozga ulanish havolasini yuborish
                                    </Button>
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
                                    <Row
                                        key={v.id}
                                        icon={<Car className="size-4" />}
                                        title={`${v.make} ${v.model ?? ''}`}
                                        subtitle={v.plate_number ?? undefined}
                                        rightSub={`${v.service_logs?.length ?? 0} servis`}
                                        onClick={() => nav.push('vehicleShow', { id: v.id })}
                                    />
                                ))}
                            </Section>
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
