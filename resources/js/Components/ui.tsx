import { Link, router } from '@inertiajs/react';
import { ChevronLeft, Inbox, Loader2, X } from 'lucide-react';
import {
    forwardRef,
    useEffect,
    type ButtonHTMLAttributes,
    type InputHTMLAttributes,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from 'react';
import type { CarMakeGroup, PaginationLink } from '@/types';

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

/** Kenglik klassi berilmagan bo'lsa w-full (aks holda ikki klass to'qnashadi). */
const widthOr = (className?: string) => (className && /(^|\s)(w-|min-w-|flex-1)/.test(className) ? '' : 'w-full');

/* ------------------------------------------------------------------ Buttons */

type Variant = 'primary' | 'dark' | 'secondary' | 'danger' | 'ghost' | 'success';
type Size = 'sm' | 'md';

const VARIANTS: Record<Variant, string> = {
    primary: 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-xs',
    dark: 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400',
    secondary:
        'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
    danger: 'bg-red-600 text-white hover:bg-red-500',
    success: 'bg-emerald-600 text-white hover:bg-emerald-500',
    ghost: 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
};

const SIZES: Record<Size, string> = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-10 px-4 text-sm gap-2',
};

const buttonClass = (variant: Variant, size: Size, className?: string) =>
    cx(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
    );

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    icon?: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
    return (
        <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} {...rest}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
            {children}
        </button>
    );
}

interface LinkButtonProps {
    href: string;
    variant?: Variant;
    size?: Size;
    icon?: ReactNode;
    className?: string;
    children?: ReactNode;
    method?: 'get' | 'post' | 'put' | 'patch' | 'delete';
    title?: string;
}

export function LinkButton({ href, variant = 'secondary', size = 'md', icon, className, children, method, title }: LinkButtonProps) {
    return (
        <Link href={href} method={method} as={method && method !== 'get' ? 'button' : 'a'} className={buttonClass(variant, size, className)} title={title}>
            {icon}
            {children}
        </Link>
    );
}

/* ------------------------------------------------------------------ Layout blocks */

export function PageHeader({
    title,
    description,
    actions,
    back,
}: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    back?: string;
}) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
                {back && (
                    <Link href={back} className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
                        <ChevronLeft className="size-3.5" /> Orqaga
                    </Link>
                )}
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
                {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Card({ className, children, padded = false }: { className?: string; children: ReactNode; padded?: boolean }) {
    return (
        <div className={cx('rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900', padded && 'p-5', className)}>
            {children}
        </div>
    );
}

export function CardHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h2>
                {description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
    );
}

type Tone = 'slate' | 'amber' | 'emerald' | 'red' | 'sky' | 'violet';

const TONES: Record<Tone, string> = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
    sky: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
    violet: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
};

export function Badge({ tone = 'slate', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
    return <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap', TONES[tone], className)}>{children}</span>;
}

const STAT_VALUE_TONES: Record<Tone, string> = {
    slate: 'text-slate-900 dark:text-white',
    amber: 'text-amber-600 dark:text-amber-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    red: 'text-red-600 dark:text-red-400',
    sky: 'text-sky-600 dark:text-sky-400',
    violet: 'text-violet-600 dark:text-violet-400',
};

export function StatCard({ label, value, hint, tone = 'slate', icon }: { label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: Tone; icon?: ReactNode }) {
    return (
        <Card className="p-4">
            <div className="flex items-start justify-between gap-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
                {icon && <div className="text-slate-400">{icon}</div>}
            </div>
            <div className={cx('mt-1 truncate font-mono text-2xl font-bold tabular-nums', STAT_VALUE_TONES[tone])}>{value}</div>
            {hint && <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
        </Card>
    );
}

export function Alert({ tone = 'amber', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
    return <div className={cx('rounded-lg px-4 py-3 text-sm', TONES[tone], className)}>{children}</div>;
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800">{icon ?? <Inbox className="size-6" />}</div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
            {description && <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

/** Ta'rif ro'yxati: label — qiymat juftliklari */
export function DescriptionList({ items }: { items: [ReactNode, ReactNode][] }) {
    return (
        <dl className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map(([label, value], i) => (
                <div key={i} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                    <dt className="shrink-0 text-slate-500 dark:text-slate-400">{label}</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-white">{value ?? '—'}</dd>
                </div>
            ))}
        </dl>
    );
}

/* ------------------------------------------------------------------ Tables */

export function Table({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div className="overflow-x-auto">
            <table className={cx('w-full border-collapse text-left text-sm', className)}>{children}</table>
        </div>
    );
}

export function Th({ children, className, align = 'left' }: { children?: ReactNode; className?: string; align?: 'left' | 'right' | 'center' }) {
    return (
        <th
            className={cx(
                'border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400',
                align === 'right' && 'text-right',
                align === 'center' && 'text-center',
                className,
            )}
        >
            {children}
        </th>
    );
}

export function Td({ children, className, align = 'left' }: { children?: ReactNode; className?: string; align?: 'left' | 'right' | 'center' }) {
    return (
        <td
            className={cx(
                'border-b border-slate-100 px-4 py-3 align-middle text-slate-700 dark:border-slate-800 dark:text-slate-300',
                align === 'right' && 'text-right',
                align === 'center' && 'text-center',
                className,
            )}
        >
            {children}
        </td>
    );
}

export function Tr({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
    return (
        <tr onClick={onClick} className={cx('transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40', onClick && 'cursor-pointer', className)}>
            {children}
        </tr>
    );
}

export function Pagination({ links }: { links: PaginationLink[] }) {
    if (!links || links.length <= 3) return null;

    return (
        <nav className="flex flex-wrap items-center justify-center gap-1 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
            {links.map((link, i) => {
                const label = link.label.replace('&laquo; Previous', '‹').replace('Next &raquo;', '›').replace('&laquo;', '‹').replace('&raquo;', '›');
                const className = cx(
                    'min-w-8 rounded-md px-2.5 py-1 text-center text-xs font-semibold',
                    link.active ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                    !link.url && 'pointer-events-none opacity-40',
                );
                return link.url ? (
                    <Link key={i} href={link.url} preserveScroll className={className}>
                        {label}
                    </Link>
                ) : (
                    <span key={i} className={className}>
                        {label}
                    </span>
                );
            })}
        </nav>
    );
}

/* ------------------------------------------------------------------ Forms */

const controlClass =
    'block rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 ' +
    'focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 ' +
    'dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:disabled:bg-slate-800';

export function Field({
    label,
    error,
    hint,
    required,
    children,
    className,
    htmlFor,
}: {
    label?: ReactNode;
    error?: string;
    hint?: ReactNode;
    required?: boolean;
    children: ReactNode;
    className?: string;
    htmlFor?: string;
}) {
    return (
        <div className={className}>
            {label && (
                <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {label}
                    {required && <span className="ml-0.5 text-red-500">*</span>}
                </label>
            )}
            {children}
            {hint && !error && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
            {error && <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
    { className, invalid, ...rest },
    ref,
) {
    return <input ref={ref} className={cx(controlClass, widthOr(className), 'h-10', invalid && 'border-red-500', className)} {...rest} />;
});

export function Select({ className, invalid, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
    return (
        <select className={cx(controlClass, widthOr(className), 'h-10 pr-8', invalid && 'border-red-500', className)} {...rest}>
            {children}
        </select>
    );
}

export function Textarea({ className, invalid, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
    return <textarea className={cx(controlClass, widthOr(className), 'py-2', invalid && 'border-red-500', className)} rows={3} {...rest} />;
}

export function Checkbox({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
    return (
        <label className={cx('inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300', className)}>
            <input type="checkbox" className="size-4 rounded border-slate-300 accent-amber-500" {...rest} />
            {label}
        </label>
    );
}

/** Avtomobil markasi tanlash: CarMake::optionGroups() formatidagi guruhlangan ro'yxat. */
export function CarMakeSelect({
    groups,
    value,
    onChange,
    invalid,
    placeholder = 'Mashina turini tanlang',
    id,
}: {
    groups: CarMakeGroup[];
    value: string;
    onChange: (value: string) => void;
    invalid?: boolean;
    placeholder?: string;
    id?: string;
}) {
    const listed = groups.some((g) => g.options.some((o) => o.value === value));
    return (
        <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} invalid={invalid}>
            <option value="">{placeholder}</option>
            {value && !listed && (
                <optgroup label="Boshqa">
                    <option value={value}>{value}</option>
                </optgroup>
            )}
            {groups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                    {group.options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </optgroup>
            ))}
        </Select>
    );
}

export function FormActions({ children }: { children: ReactNode }) {
    return <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-5 dark:border-slate-800">{children}</div>;
}

/* ------------------------------------------------------------------ Modal */

export function Modal({
    open,
    onClose,
    title,
    children,
    footer,
    size = 'md',
}: {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [open, onClose]);

    if (!open) return null;

    const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div role="dialog" aria-modal="true" className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl dark:bg-slate-900', widths[size])}>
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
                    <button type="button" onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" aria-label="Yopish">
                        <X className="size-5" />
                    </button>
                </div>
                <div className="overflow-y-auto px-5 py-4">{children}</div>
                {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">{footer}</div>}
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ Actions */

/** O'chirishdan oldin tasdiqlash va DELETE so'rovini yuborish. */
export function confirmDelete(url: string, message = "Haqiqatan ham o'chirmoqchimisiz?") {
    if (window.confirm(message)) {
        router.delete(url, { preserveScroll: true });
    }
}

export function ProgressBar({ value, tone = 'amber' }: { value: number; tone?: 'amber' | 'emerald' | 'red' | 'sky' }) {
    const colors = { amber: 'bg-amber-500', emerald: 'bg-emerald-500', red: 'bg-red-500', sky: 'bg-sky-500' };
    return (
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className={cx('h-full rounded-full transition-all', colors[tone])} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
        </div>
    );
}
