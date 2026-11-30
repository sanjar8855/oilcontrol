import { Head, Link } from '@inertiajs/react';
import { BellRing, Droplets, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';

/** Kirish / ro'yxatdan o'tish sahifalari: chapda brend paneli, o'ngda forma. */
export default function GuestLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
    return (
        <>
            <Head title={title} />
            <div className="grid min-h-screen lg:grid-cols-2">
                <div className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
                    <div className="pointer-events-none absolute -top-32 -right-32 size-96 rounded-full bg-amber-500/20 blur-3xl" />
                    <Link href="/" className="relative flex items-center gap-2.5">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-amber-500 font-mono font-bold text-slate-950">OC</span>
                        <span className="text-lg font-bold">OilControl</span>
                    </Link>

                    <div className="relative space-y-6">
                        <h2 className="max-w-md text-3xl leading-tight font-bold">Moy almashtirish ustaxonasi uchun to'liq boshqaruv tizimi</h2>
                        <ul className="space-y-3 text-sm text-slate-300">
                            <li className="flex items-center gap-3">
                                <Droplets className="size-5 text-amber-400" /> FIFO ombor — litrgacha aniq hisob
                            </li>
                            <li className="flex items-center gap-3">
                                <BellRing className="size-5 text-amber-400" /> Mijozlarga 30 / 14 / 7 kun oldin Telegram eslatma
                            </li>
                            <li className="flex items-center gap-3">
                                <ShieldCheck className="size-5 text-amber-400" /> Filiallar, rollar va nasiya nazorati
                            </li>
                        </ul>
                    </div>

                    <p className="relative text-xs text-slate-500">© {new Date().getFullYear()} OilControl</p>
                </div>

                <div className="flex items-center justify-center px-4 py-10 sm:px-8">
                    <div className="w-full max-w-md">
                        <Link href="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
                            <span className="flex size-9 items-center justify-center rounded-lg bg-amber-500 font-mono font-bold text-slate-950">OC</span>
                            <span className="text-lg font-bold">OilControl</span>
                        </Link>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
                        {subtitle && <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
                        <div className="mt-8">{children}</div>
                    </div>
                </div>
            </div>
        </>
    );
}
