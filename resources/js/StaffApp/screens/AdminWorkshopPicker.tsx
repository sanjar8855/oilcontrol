import { LogOut, Search, ShieldCheck, Store } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../lib/hooks';
import { firstError, page, send } from '../lib/http';
import { useSession } from '../lib/session';
import { confirmAsk, haptic } from '../lib/telegram';
import { Badge, Empty, Input, Loading, Row, Section } from '../ui';

interface WorkshopItem {
    id: number;
    name: string;
    owner_name: string | null;
    is_active: boolean;
    clients_count: number;
    products_count: number;
}

/**
 * Superadmin: qaysi ustaxona nomidan ishlashni tanlash.
 * Saytdagi /workshops/switch sahifasi va route'laridan foydalanadi (StaffAppBridge orqali).
 */
export default function AdminWorkshopPicker() {
    const { session, refresh, logout } = useSession();
    const toast = useToast();
    const [workshops, setWorkshops] = useState<WorkshopItem[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [q, setQ] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);

    useEffect(() => {
        page<{ workshops: WorkshopItem[] }>('/workshops/switch')
            .then((p) => setWorkshops(p.workshops))
            .catch(() => setFailed(true));
    }, []);

    const filtered = useMemo(() => {
        const s = q.trim().toLowerCase();
        if (!workshops || !s) return workshops ?? [];
        return workshops.filter((w) => w.name.toLowerCase().includes(s) || (w.owner_name ?? '').toLowerCase().includes(s));
    }, [workshops, q]);

    const pick = async (w: WorkshopItem) => {
        setBusyId(w.id);
        const r = await send('post', `/workshops/switch/${w.id}`);
        if (r.ok) {
            haptic('success');
            await refresh();
        } else {
            haptic('error');
            toast.show(firstError(r) ?? 'Xatolik', 'error');
            setBusyId(null);
        }
    };

    const out = async () => {
        if (await confirmAsk('Ilovadan chiqasizmi?')) await logout();
    };

    return (
        <div className="mx-auto max-w-lg space-y-4 px-4 pt-5 pb-10">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                        <ShieldCheck className="size-5" />
                        <span className="text-xs font-semibold tracking-wide uppercase">Admin rejimi</span>
                    </div>
                    <h1 className="mt-1 text-xl font-bold">Ustaxonani tanlang</h1>
                    <p className="text-sm text-slate-500">{session.user.name} — tanlangan ustaxona nomidan ishlaysiz</p>
                </div>
                <button type="button" onClick={out} className="rounded-full p-2 text-slate-400 active:bg-slate-100 dark:active:bg-slate-800" aria-label="Chiqish">
                    <LogOut className="size-5" />
                </button>
            </div>

            <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nomi yoki egasi bo'yicha qidirish" className="pl-9" />
            </div>

            {failed ? (
                <Empty text="Ro'yxatni yuklab bo'lmadi. Ilovani qayta oching." />
            ) : workshops === null ? (
                <Loading />
            ) : filtered.length === 0 ? (
                <Empty icon={<Store className="size-6" />} text="Ustaxona topilmadi" />
            ) : (
                <Section>
                    {filtered.map((w) => (
                        <Row
                            key={w.id}
                            icon={<Store className="size-4" />}
                            title={
                                <span className="flex items-center gap-2">
                                    {w.name}
                                    {!w.is_active && <Badge tone="red">Nofaol</Badge>}
                                </span>
                            }
                            subtitle={`${w.owner_name ?? ''} · ${w.clients_count} mijoz · ${w.products_count} mahsulot`}
                            right={busyId === w.id ? '…' : undefined}
                            onClick={busyId ? undefined : () => void pick(w)}
                        />
                    ))}
                </Section>
            )}
        </div>
    );
}
