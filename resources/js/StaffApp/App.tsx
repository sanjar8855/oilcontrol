import axios from 'axios';
import { ArrowLeftRight, BarChart3, Menu, Package, ShieldCheck, Users, Wrench } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ToastContext } from './lib/hooks';
import { send, setHttpHandlers } from './lib/http';
import { EntryContext, NavProvider, useNav, type Tab } from './lib/nav';
import { isOnboardingPath } from './lib/paths';
import { SessionContext, useSession, type StaffSession } from './lib/session';
import { applyTheme, inTelegram, initData, tg } from './lib/telegram';
import { reloadIfOutdated } from './lib/version';
import AdminWorkshopPicker from './screens/AdminWorkshopPicker';
import AuthScreen from './screens/Auth';
import Onboarding from './screens/Onboarding';
import { SCREENS } from './screens';
import { cx, Empty, Loading } from './ui';

type Boot = { status: 'loading' } | { status: 'guest' } | { status: 'error' } | { status: 'ready'; session: StaffSession };

/** Xodimlar (director/menejer) Telegram Mini App'i. */
export default function StaffApp() {
    const [boot, setBoot] = useState<Boot>({ status: 'loading' });
    const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error'; id: number } | null>(null);

    const authenticate = useCallback(async (): Promise<boolean> => {
        // Telegram ichida — imzo orqali avtomatik kirish; brauzer/PWA'da — joriy sessiya (remember cookie)
        const post = () => (inTelegram ? axios.post('/staff/auth/telegram', { initData: initData() }) : axios.post('/staff/auth/session'));
        try {
            let data;
            try {
                ({ data } = await post());
            } catch (e) {
                // Sessiya tugagan: XSRF cookie eskirgan — sahifani GET qilib yangi token olamiz va qaytaramiz
                if ((e as { response?: { status?: number } }).response?.status !== 419) throw e;
                await axios.get('/staff');
                ({ data } = await post());
            }
            if (data.authenticated) {
                setBoot({ status: 'ready', session: data });
                return true;
            }
            setBoot({ status: 'guest' });
        } catch {
            setBoot({ status: 'error' });
        }
        return false;
    }, []);

    useEffect(() => {
        applyTheme();
        tg?.ready();
        tg?.expand();
        tg?.disableVerticalSwipes?.();
        tg?.onEvent?.('themeChanged', applyTheme);
        void authenticate();
    }, [authenticate]);

    // Ilova fonda turib qayta ochilganda — yangi deploy bo'lsa bundle'ni yangilaymiz
    useEffect(() => {
        const onVisible = () => document.visibilityState === 'visible' && void reloadIfOutdated();
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, []);

    useEffect(() => {
        setHttpHandlers({
            reauth: authenticate,
            onRedirect: (path) => {
                if (isOnboardingPath(path)) void authenticate();
                return true;
            },
        });
    }, [authenticate]);

    const toastApi = useMemo(
        () => ({
            show: (text: string, tone: 'ok' | 'error' = 'ok') => setToast({ text, tone, id: Date.now() }),
        }),
        [],
    );

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 2800);
        return () => clearTimeout(t);
    }, [toast]);

    const logout = useCallback(async () => {
        await axios.post('/staff/auth/logout').catch(() => null);
        setBoot({ status: 'guest' });
    }, []);

    let content;
    if (boot.status === 'loading') content = <Loading />;
    else if (boot.status === 'error') content = <Empty text="Bog'lanishda xatolik. Ilovani qayta oching." />;
    else if (boot.status === 'guest') content = <AuthScreen onDone={(s) => setBoot({ status: 'ready', session: s })} />;
    else
        content = (
            <SessionContext.Provider value={{ session: boot.session, refresh: async () => void (await authenticate()), logout }}>
                {boot.session.admin && !boot.session.workshop ? (
                    <AdminWorkshopPicker />
                ) : boot.session.onboarding_step ? (
                    <Onboarding step={boot.session.onboarding_step} />
                ) : (
                    <NavProvider key={`${boot.session.user.id}:${boot.session.workshop?.id ?? ''}`}>
                        <Shell />
                    </NavProvider>
                )}
            </SessionContext.Provider>
        );

    return (
        <ToastContext.Provider value={toastApi}>
            <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">{content}</div>
            {toast && (
                <div key={toast.id} className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4">
                    <div
                        className={cx(
                            'rounded-2xl px-4 py-3 text-sm font-medium shadow-lg',
                            toast.tone === 'ok' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-red-600 text-white',
                        )}
                    >
                        {toast.text}
                    </div>
                </div>
            )}
        </ToastContext.Provider>
    );
}

const TABS: { tab: Tab; label: string; icon: typeof Package }[] = [
    { tab: 'products', label: 'Mahsulotlar', icon: Package },
    { tab: 'clients', label: 'Mijozlar', icon: Users },
    { tab: 'service', label: 'Xizmat', icon: Wrench },
    { tab: 'reports', label: 'Hisobot', icon: BarChart3 },
    { tab: 'more', label: "Ko'proq", icon: Menu },
];

function Shell() {
    const nav = useNav();
    const stack = nav.stacks[nav.tab];

    // Telegram'ning o'z "orqaga" tugmasi
    const popRef = useRef(nav.pop);
    popRef.current = nav.pop;
    useEffect(() => {
        const back = tg?.BackButton;
        if (!back) return;
        const handler = () => popRef.current();
        if (stack.length > 1) {
            back.show();
            back.onClick(handler);
        } else back.hide();
        return () => back.offClick(handler);
    }, [stack.length]);

    return (
        <>
            <AdminBanner />
            <main className="pb-[calc(72px+env(safe-area-inset-bottom))]">
                {(Object.keys(nav.stacks) as Tab[]).map((tab) =>
                    nav.stacks[tab].map((entry, i) => {
                        const Component = SCREENS[entry.name];
                        const visible = tab === nav.tab && i === nav.stacks[tab].length - 1;
                        return (
                            <div key={entry.key} hidden={!visible}>
                                <EntryContext.Provider value={entry}>{Component ? <Component {...entry.params} /> : <Empty text={`Ekran topilmadi: ${entry.name}`} />}</EntryContext.Provider>
                            </div>
                        );
                    }),
                )}
            </main>

            <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
                <div className="mx-auto flex h-16 max-w-lg items-stretch">
                    {TABS.map(({ tab, label, icon: Icon }) => {
                        const active = nav.tab === tab;
                        if (tab === 'service') {
                            return (
                                <button key={tab} type="button" onClick={() => nav.setTab(tab)} className="flex flex-1 flex-col items-center justify-center">
                                    <span
                                        className={cx(
                                            '-mt-6 flex size-14 items-center justify-center rounded-full shadow-lg ring-4 ring-slate-50 transition dark:ring-slate-950',
                                            active ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-amber-400 dark:bg-slate-800',
                                        )}
                                    >
                                        <Icon className="size-6" />
                                    </span>
                                    <span className={cx('mt-0.5 text-[11px] font-semibold', active ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500')}>{label}</span>
                                </button>
                            );
                        }
                        return (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => nav.setTab(tab)}
                                className={cx('flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium', active ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500')}
                            >
                                <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.8} />
                                {label}
                            </button>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}

/** Superadmin ustaxona nomidan ishlayotganini eslatadi va boshqa ustaxonaga o'tish imkonini beradi. */
function AdminBanner() {
    const { session, refresh } = useSession();
    const [busy, setBusy] = useState(false);
    if (!session.admin || !session.workshop) return null;

    const change = async () => {
        setBusy(true);
        await send('post', '/workshops/switch-exit');
        await refresh();
        setBusy(false);
    };

    return (
        <div className="flex items-center gap-2 bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950">
            <ShieldCheck className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Admin rejimi: {session.workshop.name}</span>
            <button type="button" onClick={change} disabled={busy} className="flex items-center gap-1 rounded-full bg-slate-950/10 px-2.5 py-1 active:bg-slate-950/20 disabled:opacity-60">
                <ArrowLeftRight className="size-3.5" />
                Almashtirish
            </button>
        </div>
    );
}
