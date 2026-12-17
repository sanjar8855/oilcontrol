import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    BellRing,
    Boxes,
    Building2,
    Car,
    ChevronsLeft,
    ClipboardCheck,
    Factory,
    FolderTree,
    Tag,
    GitCompareArrows,
    Globe2,
    LayoutDashboard,
    Library,
    LogOut,
    Menu,
    Moon,
    Package,
    Plus,
    Receipt,
    RefreshCw,
    Settings,
    Sun,
    Truck,
    UserCircle2,
    Users,
    Wallet,
    Wrench,
    X,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { cx } from '@/Components/ui';
import { initials, ROLE_LABELS } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

interface NavItem {
    label: string;
    route: string;
    active: string;
    icon: LucideIcon;
    permission?: string;
    hidden?: boolean;
}

interface NavGroup {
    title: string;
    items: NavItem[];
}

function useNavigation(): NavGroup[] {
    const { auth, subscription } = usePage().props;
    const t = useT();
    const permissions = auth.permissions ?? [];
    const plan = subscription?.plan;
    const canCompareBranches = plan === 'pro' || plan === 'maxsus';

    const groups: NavGroup[] = [
        {
            title: 'Asosiy',
            items: [
                { label: t('nav.dashboard'), route: 'dashboard', active: 'dashboard', icon: LayoutDashboard },
                { label: t('nav.service_logs'), route: 'service-logs.index', active: 'service-logs.*', icon: Wrench, permission: 'service-logs.manage' },
                { label: t('nav.clients'), route: 'clients.index', active: 'clients.*', icon: Users, permission: 'clients.manage' },
                { label: t('nav.vehicles'), route: 'vehicles.index', active: 'vehicles.*', icon: Car, permission: 'vehicles.manage' },
                { label: t('nav.payments', {}, "To'lovlar va nasiya"), route: 'payments.index', active: 'payments.*', icon: Receipt, permission: 'payments.manage' },
            ],
        },
        {
            title: 'Ombor',
            items: [
                { label: t('nav.products'), route: 'products.index', active: 'products.*', icon: Package, permission: 'products.manage' },
                { label: t('nav.inventories'), route: 'inventories.index', active: 'inventories.*', icon: ClipboardCheck, permission: 'products.manage' },
                { label: t('nav.suppliers'), route: 'suppliers.index', active: 'suppliers.*', icon: Truck, permission: 'suppliers.manage' },
                { label: t('nav.product_brands', {}, 'Brendlar'), route: 'product-brands.index', active: 'product-brands.*', icon: Tag, permission: 'products.manage' },
                { label: t('nav.categories'), route: 'categories.index', active: 'categories.*', icon: FolderTree, permission: 'categories.manage' },
            ],
        },
        {
            title: 'Moliya va tahlil',
            items: [
                { label: t('nav.expenses'), route: 'expenses.index', active: 'expenses.*', icon: Wallet, permission: 'expenses.manage' },
                { label: t('nav.salaries', {}, 'Oylik maoshlar'), route: 'salaries.index', active: 'salaries.*', icon: Boxes, permission: 'salaries.manage' },
                { label: t('nav.reports'), route: 'reports.index', active: 'reports.index', icon: BarChart3, permission: 'reports.view' },
                { label: t('nav.reminder_effectiveness'), route: 'reports.reminders', active: 'reports.reminders', icon: BellRing, permission: 'reports.view' },
                {
                    label: t('nav.branch_comparison'),
                    route: 'reports.branches',
                    active: 'reports.branches',
                    icon: GitCompareArrows,
                    permission: 'reports.view',
                    hidden: !canCompareBranches,
                },
            ],
        },
        {
            title: 'Boshqaruv',
            items: [
                { label: t('nav.users'), route: 'users.index', active: 'users.*', icon: UserCircle2, permission: 'users.manage' },
                { label: t('nav.branches'), route: 'branches.index', active: 'branches.*', icon: Building2, permission: 'branches.manage' },
                { label: t('nav.car_makes'), route: 'car-makes.index', active: 'car-makes.*', icon: Factory, permission: 'car-makes.manage' },
                { label: t('nav.workshop_settings'), route: 'workshop-settings.edit', active: 'workshop-settings.*', icon: Settings, permission: 'workshop-settings.manage' },
            ],
        },
        {
            title: 'Platforma',
            items: [
                { label: t('nav.workshops'), route: 'workshops.index', active: 'workshops.*', icon: Globe2, permission: 'workshops.manage' },
                { label: t('nav.global_products'), route: 'global-products.index', active: 'global-products.*', icon: Library, permission: 'global-products.manage' },
                { label: t('nav.global_brands'), route: 'brands.index', active: 'brands.*', icon: Tag, permission: 'global-products.manage' },
                { label: t('nav.global_categories'), route: 'global-categories.index', active: 'global-categories.*', icon: FolderTree, permission: 'global-products.manage' },
            ],
        },
    ];

    return groups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => !item.hidden && (!item.permission || permissions.includes(item.permission))),
        }))
        .filter((group) => group.items.length > 0);
}

function FlashToast() {
    const { flash } = usePage().props;
    const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        if (flash?.success) setMessage({ tone: 'success', text: flash.success });
        else if (flash?.error) setMessage({ tone: 'error', text: flash.error });
        else return;

        const timer = window.setTimeout(() => setMessage(null), 5000);
        return () => window.clearTimeout(timer);
    }, [flash]);

    if (!message) return null;

    return (
        <div
            role="status"
            className={cx(
                'fixed top-4 right-4 z-[60] flex max-w-sm items-start gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg',
                message.tone === 'success' ? 'bg-emerald-600' : 'bg-red-600',
            )}
        >
            <span className="flex-1">{message.text}</span>
            <button type="button" onClick={() => setMessage(null)} className="opacity-80 hover:opacity-100" aria-label="Yopish">
                <X className="size-4" />
            </button>
        </div>
    );
}

function SubscriptionBanner() {
    const { subscription, auth } = usePage().props;
    const t = useT();
    if (!subscription) return null;

    let tone: 'error' | 'warning' | null = null;
    let message = '';

    if (!subscription.active) {
        tone = 'error';
        message = subscription.onTrial === false && subscription.daysRemaining !== null ? t('subscription.subscription_expired') : t('subscription.trial_expired');
    } else if (subscription.daysRemaining !== null && subscription.daysRemaining <= 7) {
        tone = 'warning';
        message = subscription.onTrial
            ? t('subscription.trial_ending', { days: subscription.daysRemaining })
            : t('subscription.subscription_ending', { days: subscription.daysRemaining });
    }

    if (!tone) return null;

    return (
        <div className={cx('px-4 py-2 text-center text-xs font-semibold', tone === 'error' ? 'bg-red-600 text-white' : 'bg-amber-400 text-amber-950')}>
            {message}{' '}
            {auth.user?.role === 'director' && (
                <Link href={route('profile.edit')} className="underline">
                    {t('subscription.details')}
                </Link>
            )}
        </div>
    );
}

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
    const groups = useNavigation();
    const { auth, activeWorkshop, workshop, branch } = usePage().props;
    const t = useT();
    const user = auth.user!;
    const isSuperAdmin = user.role === 'superadmin';

    return (
        <div className="flex h-full flex-col">
            <div className={cx('flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-200 px-4 dark:border-slate-800', collapsed && 'justify-center px-0')}>
                <Link href={route('dashboard')} className="flex items-center gap-2.5" onClick={onNavigate}>
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 font-mono text-sm font-bold text-slate-950">OC</span>
                    {!collapsed && (
                        <span className="min-w-0">
                            <span className="block text-base leading-none font-bold tracking-tight text-slate-900 dark:text-white">OilControl</span>
                            <span className="mt-0.5 block truncate text-[11px] text-slate-500 dark:text-slate-400">{workshop?.name ?? 'Avtoservis SaaS'}</span>
                        </span>
                    )}
                </Link>
            </div>

            {!collapsed && (
                <div className="mx-3 mt-3 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500">Filial</span>
                        <span className="truncate font-medium text-slate-800 dark:text-slate-200">{branch?.name ?? 'Barcha filiallar'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-1.5 dark:border-slate-800">
                        <span className="text-[11px] text-slate-500">Rolingiz</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">{ROLE_LABELS[user.role ?? ''] ?? user.role}</span>
                    </div>
                </div>
            )}

            <nav className="flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-3 py-4">
                {groups.map((group) => (
                    <div key={group.title}>
                        {!collapsed && <div className="mb-1 px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase">{group.title}</div>}
                        <div className="space-y-0.5">
                            {group.items.map((item) => {
                                const isActive = route().current(item.active);
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.route}
                                        href={route(item.route)}
                                        title={item.label}
                                        onClick={onNavigate}
                                        className={cx(
                                            'flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                                            collapsed && 'justify-center px-0',
                                            isActive
                                                ? 'bg-amber-500 text-slate-950'
                                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
                                        )}
                                    >
                                        <Icon className="size-4 shrink-0" />
                                        {!collapsed && <span className="truncate">{item.label}</span>}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            {isSuperAdmin && (
                <div className="border-t border-slate-200 px-3 py-3 dark:border-slate-800">
                    <Link
                        href={route('workshops.switch.index')}
                        title={activeWorkshop?.name ?? t('nav.workshop_not_selected')}
                        className={cx(
                            'flex items-center gap-2 rounded-lg bg-violet-100 px-3 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-200 dark:bg-violet-500/15 dark:text-violet-300',
                            collapsed && 'justify-center px-0',
                        )}
                    >
                        <RefreshCw className="size-3.5 shrink-0" />
                        {!collapsed && <span className="truncate">{activeWorkshop?.name ?? t('nav.workshop_not_selected')}</span>}
                    </Link>
                </div>
            )}

            <div className="border-t border-slate-200 p-3 dark:border-slate-800">
                <div className={cx('flex items-center gap-2', collapsed && 'flex-col')}>
                    <Link href={route('profile.edit')} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" title={t('nav.profile')}>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white dark:bg-slate-700">{initials(user.name)}</span>
                        {!collapsed && (
                            <span className="min-w-0">
                                <span className="block truncate text-xs font-semibold text-slate-900 dark:text-white">{user.name}</span>
                                <span className="block truncate text-[11px] text-slate-500">{user.phone ?? user.email}</span>
                            </span>
                        )}
                    </Link>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        title={t('nav.logout')}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                    >
                        <LogOut className="size-4" />
                    </Link>
                </div>
            </div>
        </div>
    );
}

const COLLAPSE_KEY = 'oilcontrol-sidebar-collapsed';

export default function AppLayout({ title, children, actions, titleActions }: { title?: string; children: ReactNode; actions?: ReactNode; titleActions?: ReactNode }) {
    const { locale, auth } = usePage().props;
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const { dark, toggle } = useTheme();
    const permissions = auth.permissions ?? [];

    useEffect(() => {
        try {
            setCollapsed(localStorage.getItem(COLLAPSE_KEY) === 'true');
        } catch {
            /* localStorage mavjud emas */
        }
    }, []);

    // Sahifa almashganda mobil menyuni yopamiz
    useEffect(() => router.on('navigate', () => setMobileOpen(false)), []);

    const toggleCollapsed = () => {
        setCollapsed((value) => {
            try {
                localStorage.setItem(COLLAPSE_KEY, String(!value));
            } catch {
                /* e'tiborsiz */
            }
            return !value;
        });
    };

    const switchLocale = (next: 'uz' | 'ru') => {
        if (next !== locale) router.patch(route('locale.update'), { locale: next }, { preserveScroll: true, preserveState: true });
    };

    return (
        <>
            {title && <Head title={title} />}
            <FlashToast />

            <div className="flex min-h-screen">
                {/* Mobil fon */}
                {mobileOpen && <div className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" onClick={() => setMobileOpen(false)} />}

                <aside
                    className={cx(
                        'fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900',
                        'lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:transition-[width]',
                        collapsed ? 'lg:w-[72px]' : 'lg:w-64',
                        mobileOpen ? 'translate-x-0' : '-translate-x-full',
                    )}
                >
                    <Sidebar collapsed={collapsed && !mobileOpen} onNavigate={() => setMobileOpen(false)} />
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/85">
                        <button type="button" onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800" aria-label="Menyu">
                            <Menu className="size-5" />
                        </button>
                        <button
                            type="button"
                            onClick={toggleCollapsed}
                            className="hidden rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:block dark:hover:bg-slate-800"
                            aria-label="Menyuni yig'ish"
                        >
                            <ChevronsLeft className={cx('size-4 transition-transform', collapsed && 'rotate-180')} />
                        </button>

                        <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div className="min-w-0 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</div>
                            {titleActions}
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="hidden items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 text-xs sm:flex dark:bg-slate-800">
                                {(['uz', 'ru'] as const).map((code) => (
                                    <button
                                        key={code}
                                        type="button"
                                        onClick={() => switchLocale(code)}
                                        className={cx(
                                            'rounded-md px-2.5 py-1 font-semibold uppercase transition-colors',
                                            locale === code ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white' : 'text-slate-500',
                                        )}
                                    >
                                        {code}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={toggle}
                                className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                aria-label="Mavzuni almashtirish"
                            >
                                {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                            </button>
                            {actions}
                            {permissions.includes('service-logs.manage') && (
                                <Link
                                    href={route('service-logs.create')}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                                >
                                    <Plus className="size-4" />
                                    <span className="hidden sm:inline">Yangi servis</span>
                                </Link>
                            )}
                        </div>
                    </header>

                    <SubscriptionBanner />

                    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
                </div>
            </div>
        </>
    );
}
