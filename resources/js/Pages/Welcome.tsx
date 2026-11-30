import { Head, Link, usePage } from '@inertiajs/react';
import { BarChart3, BellRing, Check, Droplets, Send, Users, Wallet, Wrench } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { formatNumber } from '@/lib/format';

interface Plan {
    name: string;
    price: number | null;
    branches: number | null;
    users: number | null;
}

const FEATURE_ICONS = [Droplets, Wallet, Users, BarChart3, Send, Wrench];
const CONTACT_PHONE = '+998937058855';

/** Ommaviy landing (uz / ru). Matnlar lang/{locale}/landing.php dan olinadi. */
export default function Welcome({ canLogin, canRegister, plans }: { canLogin: boolean; canRegister: boolean; plans: Record<string, Plan> }) {
    const t = useT();
    const { locale, auth, translations } = usePage().props;
    const landing = (translations.landing ?? {}) as {
        features?: { items?: { title: string; desc: string }[] };
        pricing?: Record<string, { features?: string[] }>;
    };
    const featureItems = landing.features?.items ?? [];
    const planFeatures = (key: string) => landing.pricing?.[key]?.features ?? [];

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'OilControl',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: 'https://oilcontrol.uz',
        description: t('landing.meta.description'),
        offers: ['start', 'pro']
            .filter((key) => plans[key]?.price)
            .map((key) => ({ '@type': 'Offer', name: plans[key].name, price: String(plans[key].price), priceCurrency: 'UZS', url: 'https://oilcontrol.uz/#pricing' })),
    };

    return (
        <>
            <Head title={t('landing.meta.title')}>
                <meta name="description" content={t('landing.meta.description')} />
                <link rel="alternate" hrefLang="uz" href="https://oilcontrol.uz/" />
                <link rel="alternate" hrefLang="ru" href="https://oilcontrol.uz/ru" />
                <link rel="alternate" hrefLang="x-default" href="https://oilcontrol.uz/" />
                <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
            </Head>

            <div className="min-h-screen bg-slate-950 text-white">
                <header className="fixed top-0 z-50 w-full border-b border-white/10 bg-slate-950/80 backdrop-blur-lg">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                        <Link href="/" className="flex items-center gap-2.5">
                            <span className="flex size-9 items-center justify-center rounded-lg bg-amber-500 font-mono font-bold text-slate-950">OC</span>
                            <span className="text-xl font-bold">OilControl</span>
                        </Link>
                        <nav className="flex items-center gap-2 sm:gap-4">
                            <a href={locale === 'ru' ? '/' : '/ru'} className="px-2 text-sm text-slate-400 hover:text-white">
                                {locale === 'ru' ? "O'zbekcha" : 'Русский'}
                            </a>
                            {canLogin &&
                                (auth.user ? (
                                    <Link href={route('dashboard')} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400">
                                        {t('landing.nav.dashboard')}
                                    </Link>
                                ) : (
                                    <>
                                        <Link href={route('login')} className="px-2 text-sm font-semibold text-slate-300 hover:text-white">
                                            {t('landing.nav.login')}
                                        </Link>
                                        {canRegister && (
                                            <Link href={route('register')} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400">
                                                {t('landing.nav.register')}
                                            </Link>
                                        )}
                                    </>
                                ))}
                        </nav>
                    </div>
                </header>

                {/* Hero */}
                <section className="relative overflow-hidden px-4 pt-32 pb-20 sm:px-6 lg:px-8">
                    <div className="pointer-events-none absolute top-0 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-amber-500/15 blur-3xl" />
                    <div className="relative mx-auto max-w-4xl text-center">
                        <h1 className="text-4xl leading-tight font-extrabold tracking-tight sm:text-6xl">
                            {t('landing.hero.title_line1')}
                            <br />
                            <span className="text-amber-400">{t('landing.hero.title_line2')}</span>
                        </h1>
                        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">{t('landing.hero.subtitle')}</p>
                        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                            <Link href={route('register')} className="rounded-xl bg-amber-500 px-8 py-4 text-base font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400">
                                {t('landing.hero.cta_trial')}
                            </Link>
                            <a href="#features" className="rounded-xl border border-white/15 px-8 py-4 text-base font-semibold hover:bg-white/5">
                                {t('landing.hero.cta_more')}
                            </a>
                        </div>
                        <p className="mt-6 text-sm text-slate-400" dangerouslySetInnerHTML={{ __html: t('landing.hero.perks') }} />
                    </div>

                    {/* Mahsulot ko'rinishi: kassadagi chekning kichik namunasi */}
                    <div className="relative mx-auto mt-16 grid max-w-5xl gap-4 sm:grid-cols-3">
                        {[
                            { icon: Droplets, title: 'Cobalt 1.5 · 3.75 L', text: 'Moy hajmi va mos filtr avtomatik taklif qilinadi' },
                            { icon: BellRing, title: '30 / 14 / 7 kun', text: 'Mijozga Telegram orqali servis eslatmasi' },
                            { icon: BarChart3, title: 'FIFO tannarx', text: 'Har bir sotuvning haqiqiy foydasi' },
                        ].map(({ icon: Icon, title, text }) => (
                            <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                                <Icon className="size-6 text-amber-400" />
                                <div className="mt-3 font-mono font-bold">{title}</div>
                                <div className="mt-1 text-sm text-slate-400">{text}</div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Features */}
                <section id="features" className="px-4 py-20 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-7xl">
                        <div className="text-center">
                            <h2 className="text-3xl font-bold sm:text-4xl">{t('landing.features.title')}</h2>
                            <p className="mt-3 text-slate-400">{t('landing.features.subtitle')}</p>
                        </div>
                        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {featureItems.map((item, i) => {
                                const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length];
                                return (
                                    <div key={item.title} className="rounded-2xl border border-white/10 bg-slate-900 p-6 transition hover:border-amber-500/50">
                                        <div className="flex size-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                                            <Icon className="size-5" />
                                        </div>
                                        <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                                        <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Pricing */}
                <section id="pricing" className="px-4 py-20 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-6xl">
                        <div className="text-center">
                            <h2 className="text-3xl font-bold sm:text-4xl">{t('landing.pricing.title')}</h2>
                            <p className="mt-3 text-slate-400">{t('landing.pricing.subtitle')}</p>
                        </div>
                        <div className="mt-12 grid gap-6 md:grid-cols-3">
                            {(['start', 'pro', 'maxsus'] as const).map((key) => {
                                const popular = key === 'pro';
                                const price = plans[key]?.price;
                                return (
                                    <div key={key} className={`relative flex flex-col rounded-2xl border p-7 ${popular ? 'border-amber-500 bg-amber-500/5' : 'border-white/10 bg-slate-900'}`}>
                                        {popular && (
                                            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-bold text-slate-950">{t('landing.pricing.popular')}</span>
                                        )}
                                        <h3 className="text-xl font-bold">{t(`landing.pricing.${key}.name`)}</h3>
                                        <p className="mt-1 text-sm text-slate-400">{t(`landing.pricing.${key}.subtitle`)}</p>
                                        <div className="mt-6">
                                            {price ? (
                                                <>
                                                    <span className="font-mono text-4xl font-extrabold">{formatNumber(price)}</span>{' '}
                                                    <span className="text-sm text-slate-400">{t('landing.pricing.per_month')}</span>
                                                </>
                                            ) : (
                                                <span className="text-4xl font-extrabold">{t('landing.pricing.maxsus.price')}</span>
                                            )}
                                        </div>
                                        <ul className="mt-6 flex-1 space-y-3 text-sm">
                                            {planFeatures(key).map((feature) => (
                                                <li key={feature} className="flex gap-2.5 text-slate-300">
                                                    <Check className="mt-0.5 size-4 shrink-0 text-amber-400" /> {feature}
                                                </li>
                                            ))}
                                        </ul>
                                        {key === 'maxsus' ? (
                                            <a href={`tel:${CONTACT_PHONE}`} className="mt-8 rounded-xl border border-white/15 py-3 text-center font-semibold hover:bg-white/5">
                                                {t('landing.pricing.maxsus.cta')}
                                            </a>
                                        ) : (
                                            <Link
                                                href={route('register')}
                                                className={`mt-8 rounded-xl py-3 text-center font-semibold ${popular ? 'bg-amber-500 text-slate-950 hover:bg-amber-400' : 'border border-white/15 hover:bg-white/5'}`}
                                            >
                                                {t(`landing.pricing.${key}.cta`)}
                                            </Link>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <p className="mt-8 text-center text-sm text-slate-400" dangerouslySetInnerHTML={{ __html: t('landing.pricing.note') }} />
                    </div>
                </section>

                {/* CTA */}
                <section className="px-4 py-20 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-4xl rounded-3xl bg-amber-500 px-8 py-14 text-center text-slate-950">
                        <h2 className="text-3xl font-extrabold">{t('landing.cta_section.title')}</h2>
                        <p className="mt-3 text-slate-800">{t('landing.cta_section.subtitle')}</p>
                        <Link href={route('register')} className="mt-8 inline-block rounded-xl bg-slate-950 px-8 py-4 font-bold text-white hover:bg-slate-800">
                            {t('landing.cta_section.button')}
                        </Link>
                    </div>
                </section>

                <footer className="border-t border-white/10 px-4 py-12 sm:px-6 lg:px-8">
                    <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-4">
                        <div>
                            <div className="flex items-center gap-2.5">
                                <span className="flex size-8 items-center justify-center rounded-lg bg-amber-500 font-mono text-sm font-bold text-slate-950">OC</span>
                                <span className="font-bold">OilControl</span>
                            </div>
                            <p className="mt-3 text-sm text-slate-400">{t('landing.footer.tagline')}</p>
                        </div>
                        <div>
                            <h3 className="mb-3 font-semibold">{t('landing.footer.product')}</h3>
                            <ul className="space-y-2 text-sm text-slate-400">
                                <li>
                                    <a href="#features" className="hover:text-white">
                                        {t('landing.footer.features_link')}
                                    </a>
                                </li>
                                <li>
                                    <a href="#pricing" className="hover:text-white">
                                        {t('landing.footer.pricing_link')}
                                    </a>
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h3 className="mb-3 font-semibold">{t('landing.footer.support')}</h3>
                            <ul className="space-y-2 text-sm text-slate-400">
                                <li>
                                    <a href={`tel:${CONTACT_PHONE}`} className="hover:text-white">
                                        {t('landing.footer.contact_link')}
                                    </a>
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h3 className="mb-3 font-semibold">{t('landing.footer.contact')}</h3>
                            <ul className="space-y-2 text-sm text-slate-400">
                                <li>{t('landing.footer.city')}</li>
                                <li>
                                    <a href={`tel:${CONTACT_PHONE}`} className="font-mono hover:text-white">
                                        +998 93 705 88 55
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                    <p className="mx-auto mt-10 max-w-7xl text-center text-xs text-slate-500">{t('landing.footer.copyright')}</p>
                </footer>
            </div>
        </>
    );
}
