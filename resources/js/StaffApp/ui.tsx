import { Check, ChevronLeft, ChevronRight, Loader2, Lock, RotateCw, Search, WifiOff, X } from 'lucide-react';
import { useEffect, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cx } from '@/Components/ui';
import type { PageState } from './lib/hooks';
import { useNav } from './lib/nav';
import { reloadIfOutdated } from './lib/version';

export { cx };

/* ---------- Ekran karkasi ---------- */

export function Screen({ title, subtitle, action, children, footer }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; children: ReactNode; footer?: ReactNode }) {
    const nav = useNav();
    const canBack = nav.stacks[nav.tab].length > 1;
    const [spinning, setSpinning] = useState(false);
    const refresh = async () => {
        setSpinning(true);
        window.setTimeout(() => setSpinning(false), 700);
        if (await reloadIfOutdated()) return;
        nav.refresh();
    };

    return (
        <div className="min-h-full">
            <header className="sticky top-0 z-20 flex min-h-14 items-center gap-1 border-b border-slate-200/70 bg-white/90 px-2 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
                {canBack ? (
                    <button type="button" onClick={nav.pop} className="rounded-full p-2 text-slate-500 active:bg-slate-100 dark:active:bg-slate-800" aria-label="Orqaga">
                        <ChevronLeft className="size-5" />
                    </button>
                ) : (
                    <span className="w-2" />
                )}
                <div className="min-w-0 flex-1 py-2">
                    <h1 className="truncate text-[17px] leading-tight font-bold">{title}</h1>
                    {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
                </div>
                {action && <div className="flex shrink-0 items-center gap-1">{action}</div>}
                <button type="button" onClick={refresh} className="mr-1 shrink-0 rounded-full p-2 text-slate-500 active:bg-slate-100 dark:active:bg-slate-800" aria-label="Yangilash">
                    <RotateCw className={cx('size-5', spinning && 'animate-spin')} />
                </button>
            </header>
            <div className="space-y-4 px-4 pt-4 pb-6">{children}</div>
            {footer && (
                <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-10 border-t border-slate-200/70 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
                    {footer}
                </div>
            )}
        </div>
    );
}

export function IconButton({ onClick, label, children }: { onClick: () => void; label: string; children: ReactNode }) {
    return (
        <button type="button" onClick={onClick} aria-label={label} className="rounded-full p-2 text-slate-600 active:bg-slate-100 dark:text-slate-300 dark:active:bg-slate-800">
            {children}
        </button>
    );
}

/** Sahifa ma'lumoti yuklanguncha / xato bo'lsa umumiy holatlar. */
export function Gate<P>({ state, children }: { state: PageState<P>; children: (data: P) => ReactNode }) {
    if (state.data) return <>{children(state.data)}</>;
    if (state.loading) return <Loading />;
    if (state.error === 'forbidden') return <Forbidden />;
    return (
        <Empty icon={<WifiOff className="size-6" />} text="Ma'lumotni yuklab bo'lmadi">
            <Button variant="secondary" onClick={state.reload}>
                Qayta urinish
            </Button>
        </Empty>
    );
}

export function Loading() {
    return (
        <div className="flex justify-center py-16 text-slate-400">
            <Loader2 className="size-6 animate-spin" />
        </div>
    );
}

export function Forbidden() {
    return <Empty icon={<Lock className="size-6" />} text="Bu bo'lim uchun ruxsatingiz yo'q" />;
}

export function Empty({ text, icon, children }: { text: string; icon?: ReactNode; children?: ReactNode }) {
    return (
        <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-slate-500">
            {icon && <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">{icon}</span>}
            <p>{text}</p>
            {children}
        </div>
    );
}

/* ---------- Ro'yxatlar ---------- */

export function Section({ title, children, action, className }: { title?: ReactNode; children: ReactNode; action?: ReactNode; className?: string }) {
    return (
        <section className={className}>
            {(title || action) && (
                <div className="mb-1.5 flex items-center justify-between px-1">
                    <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{title}</h2>
                    {action}
                </div>
            )}
            <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/60 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">{children}</div>
        </section>
    );
}

export function Row({
    title,
    subtitle,
    right,
    rightSub,
    onClick,
    icon,
    danger,
}: {
    title: ReactNode;
    subtitle?: ReactNode;
    right?: ReactNode;
    rightSub?: ReactNode;
    onClick?: () => void;
    icon?: ReactNode;
    danger?: boolean;
}) {
    const body = (
        <>
            {icon && <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{icon}</span>}
            <span className="min-w-0 flex-1">
                <span className={cx('block truncate text-[15px] font-medium', danger && 'text-red-600')}>{title}</span>
                {subtitle && <span className="block truncate text-xs text-slate-500">{subtitle}</span>}
            </span>
            {(right !== undefined || rightSub) && (
                <span className="shrink-0 text-right">
                    {right !== undefined && <span className="block text-sm font-semibold [font-variant-numeric:tabular-nums]">{right}</span>}
                    {rightSub && <span className="block text-xs text-slate-500">{rightSub}</span>}
                </span>
            )}
            {onClick && <ChevronRight className="size-4 shrink-0 text-slate-300" />}
        </>
    );
    const cls = 'flex w-full items-center gap-3 px-4 py-3 text-left';
    return onClick ? (
        <button type="button" onClick={onClick} className={cx(cls, 'active:bg-slate-50 dark:active:bg-slate-800/60')}>
            {body}
        </button>
    ) : (
        <div className={cls}>{body}</div>
    );
}

/** Kalit — qiymat qatori (ko'rish ekranlari uchun). */
/** Tanlanadigan qator (checkbox). `disabled` — tanlab bo'lmaydi (masalan allaqachon qo'shilgan). */
export function CheckRow({
    title,
    subtitle,
    right,
    checked,
    disabled,
    onToggle,
}: {
    title: ReactNode;
    subtitle?: ReactNode;
    right?: ReactNode;
    checked: boolean;
    disabled?: boolean;
    onToggle: () => void;
}) {
    return (
        <button
            type="button"
            onClick={disabled ? undefined : onToggle}
            disabled={disabled}
            className={cx('flex w-full items-center gap-3 px-4 py-3 text-left', disabled ? 'opacity-60' : 'active:bg-slate-50 dark:active:bg-slate-800/60')}
        >
            <span
                className={cx(
                    'flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition',
                    checked ? 'border-amber-500 bg-amber-500 text-slate-950' : 'border-slate-300 dark:border-slate-600',
                    disabled && 'border-emerald-500 bg-emerald-500 text-white',
                )}
            >
                {(checked || disabled) && <Check className="size-4" strokeWidth={3} />}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-snug font-medium">{title}</span>
                {subtitle && <span className="block truncate text-xs text-slate-500">{subtitle}</span>}
            </span>
            {right !== undefined && <span className="shrink-0 text-right text-sm font-semibold [font-variant-numeric:tabular-nums]">{right}</span>}
        </button>
    );
}

export function Info({ items }: { items: [ReactNode, ReactNode][] }) {
    return (
        <>
            {items
                .filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== '—')
                .map(([k, v], i) => (
                    <div key={i} className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm">
                        <span className="text-slate-500">{k}</span>
                        <span className="text-right font-medium">{v}</span>
                    </div>
                ))}
        </>
    );
}

export function Stat({ label, value, tone = 'slate', hint }: { label: ReactNode; value: ReactNode; tone?: 'slate' | 'emerald' | 'red' | 'amber'; hint?: ReactNode }) {
    const tones = {
        slate: '',
        emerald: 'text-emerald-600 dark:text-emerald-400',
        red: 'text-red-600 dark:text-red-400',
        amber: 'text-amber-600 dark:text-amber-400',
    };
    return (
        <div className="rounded-2xl bg-white p-3.5 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
            <p className="text-xs text-slate-500">{label}</p>
            <p className={cx('mt-1 text-lg leading-tight font-bold [font-variant-numeric:tabular-nums]', tones[tone])}>{value}</p>
            {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
        </div>
    );
}

export function Badge({ tone = 'slate', children }: { tone?: 'slate' | 'emerald' | 'red' | 'amber' | 'sky'; children: ReactNode }) {
    const tones = {
        slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
        emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
        red: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
        amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
        sky: 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
    };
    return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold', tones[tone])}>{children}</span>;
}

/* ---------- Tugmalar ---------- */

export function Button({
    children,
    onClick,
    variant = 'primary',
    loading,
    disabled,
    type = 'button',
    icon,
    className,
}: {
    children: ReactNode;
    onClick?: () => void;
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    loading?: boolean;
    disabled?: boolean;
    type?: 'button' | 'submit';
    icon?: ReactNode;
    className?: string;
}) {
    const variants = {
        primary: 'bg-amber-500 text-slate-950 active:bg-amber-600',
        secondary: 'bg-slate-100 text-slate-800 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:active:bg-slate-700',
        danger: 'bg-red-50 text-red-600 active:bg-red-100 dark:bg-red-950/60 dark:text-red-300',
        ghost: 'text-amber-600 active:bg-amber-50 dark:text-amber-400 dark:active:bg-slate-800',
    };
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled || loading}
            className={cx('flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition disabled:opacity-50', variants[variant], className)}
        >
            {loading ? <Loader2 className="size-5 animate-spin" /> : icon}
            {children}
        </button>
    );
}

/* ---------- Forma elementlari ---------- */

const inputCls =
    'block w-full rounded-xl border-0 bg-slate-100 px-3.5 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-amber-500 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900';

export function Field({ label, error, hint, children, required }: { label: ReactNode; error?: string; hint?: ReactNode; children: ReactNode; required?: boolean }) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </span>
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
            {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
        </label>
    );
}

export function Input({ invalid, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
    return <input {...rest} className={cx(inputCls, invalid && 'ring-2 ring-red-400', className)} />;
}

export function Select({ invalid, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
    return (
        <select {...rest} className={cx(inputCls, 'appearance-none', invalid && 'ring-2 ring-red-400', className)}>
            {children}
        </select>
    );
}

export function Textarea({ invalid, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
    return <textarea rows={3} {...rest} className={cx(inputCls, invalid && 'ring-2 ring-red-400', className)} />;
}

export function Toggle({ label, checked, onChange, hint }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: ReactNode }) {
    return (
        <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 py-1 text-left">
            <span>
                <span className="block text-[15px] font-medium">{label}</span>
                {hint && <span className="block text-xs text-slate-500">{hint}</span>}
            </span>
            <span className={cx('relative h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700')}>
                <span className={cx('absolute top-0.5 size-6 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
            </span>
        </button>
    );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: [T, ReactNode][]; value: T; onChange: (v: T) => void }) {
    return (
        <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {options.map(([v, label]) => (
                <button
                    key={v}
                    type="button"
                    onClick={() => onChange(v)}
                    className={cx('flex-1 rounded-lg px-2 py-2 text-sm font-semibold transition', value === v ? 'bg-white shadow-xs dark:bg-slate-900' : 'text-slate-500')}
                >
                    {label}
                </button>
            ))}
        </div>
    );
}

/** Kechiktirilgan (debounce) qidiruv maydoni. */
export function SearchBar({ value, onChange, placeholder = 'Qidirish…', delay = 350 }: { value: string; onChange: (v: string) => void; placeholder?: string; delay?: number }) {
    const [text, setText] = useState(value);
    useEffect(() => setText(value), [value]);
    useEffect(() => {
        if (text === value) return;
        const t = setTimeout(() => onChange(text), delay);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text]);
    return (
        <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className={cx(inputCls, 'pr-9 pl-10')} type="search" />
            {text && (
                <button type="button" onClick={() => (setText(''), onChange(''))} className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-slate-400" aria-label="Tozalash">
                    <X className="size-4" />
                </button>
            )}
        </div>
    );
}

/** Pastdan chiquvchi panel (menyu, tanlov). */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/40" onClick={onClose}>
            <div
                className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-slate-50 px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] dark:bg-slate-950"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
                {title && <h3 className="mb-3 text-base font-bold">{title}</h3>}
                {children}
            </div>
        </div>
    );
}

/** Sahifalangan ro'yxat oxiridagi "Yana yuklash" tugmasi. */
export function LoadMore({ hasMore, loading, onClick }: { hasMore: boolean; loading: boolean; onClick: () => void }) {
    if (!hasMore) return null;
    return (
        <Button variant="secondary" loading={loading} onClick={onClick}>
            Yana yuklash
        </Button>
    );
}
