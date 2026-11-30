import { Head, router } from '@inertiajs/react';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/Components/ui';

const STEPS = ['Ombor', 'Mijoz va avto', 'Birinchi servis', 'Natija'];

/** Yangi ustaxona uchun majburiy 4 qadamli o'qitish sikli. */
export default function OnboardingLayout({ step, title, description, children }: { step: number; title: string; description?: string; children: ReactNode }) {
    const exit = () => {
        if (window.confirm("O'qitish rejimidan chiqmoqchimisiz?")) {
            router.post(route('onboarding.skip'));
        }
    };

    return (
        <>
            <Head title={title} />
            <div className="flex min-h-screen flex-col items-center px-4 py-8 sm:py-12">
                <div className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-amber-500 font-mono font-bold text-slate-950">OC</span>
                    <span className="text-lg font-bold">OilControl</span>
                </div>

                <ol className="mt-8 flex w-full max-w-2xl items-center">
                    {STEPS.map((label, index) => {
                        const number = index + 1;
                        const done = number < step;
                        const current = number === step;
                        return (
                            <li key={label} className="flex flex-1 items-center last:flex-none">
                                <div className="flex flex-col items-center gap-1.5">
                                    <span
                                        className={cx(
                                            'flex size-8 items-center justify-center rounded-full text-xs font-bold',
                                            done && 'bg-emerald-500 text-white',
                                            current && 'bg-amber-500 text-slate-950 ring-4 ring-amber-500/20',
                                            !done && !current && 'bg-slate-200 text-slate-500 dark:bg-slate-800',
                                        )}
                                    >
                                        {done ? <Check className="size-4" /> : number}
                                    </span>
                                    <span className={cx('hidden text-[11px] font-semibold sm:block', current ? 'text-slate-900 dark:text-white' : 'text-slate-400')}>{label}</span>
                                </div>
                                {number < STEPS.length && <div className={cx('mx-2 mb-5 h-0.5 flex-1 rounded sm:mb-6', done ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800')} />}
                            </li>
                        );
                    })}
                </ol>

                <div className="mt-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-6">
                        <div className="text-xs font-bold tracking-wider text-amber-600 uppercase">
                            {step}-qadam / {STEPS.length}
                        </div>
                        <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{title}</h1>
                        {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
                    </div>
                    {children}
                </div>

                <button type="button" onClick={exit} className="mt-5 text-sm text-slate-500 underline hover:text-slate-800 dark:hover:text-slate-300">
                    O'qitish rejimidan chiqish
                </button>
            </div>
        </>
    );
}
