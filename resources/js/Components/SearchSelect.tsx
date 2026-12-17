import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * Select2 uslubidagi qidiruvli tanlov (nom bo'yicha). Ro'yxatdan qidirib tanlanadi;
 * mos kelmasa — "+ «...» qo'shish" (yangi nom; server uni globalga ham qo'shadi).
 * Sayt va Telegram mini ilovada bir xil ishlatiladi.
 */
export type SearchOption = { value: string; label: string; group?: string };

const norm = (o: string | SearchOption): SearchOption => (typeof o === 'string' ? { value: o, label: o } : o);
const fullText = (o: SearchOption) => (o.group ? `${o.group} ${o.label}` : o.label);

export default function SearchSelect({
    value,
    onChange,
    options,
    placeholder = 'Tanlang…',
    allowCreate = true,
    invalid,
    className,
}: {
    value: string;
    onChange: (name: string) => void;
    /** Oddiy nomlar yoki {value, label, group} (group — qidiruvda ham hisobga olinadi, kulrang prefiks). */
    options: (string | SearchOption)[];
    placeholder?: string;
    allowCreate?: boolean;
    invalid?: boolean;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const root = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const opts = useMemo(() => options.map(norm), [options]);
    const q = query.trim().toLowerCase();
    // Har bir so'z alohida mos kelishi kerak: "gac m6" → "GAC Aion M6".
    const words = q.split(/\s+/).filter(Boolean);
    const filtered = useMemo(
        () => (words.length ? opts.filter((o) => words.every((w) => fullText(o).toLowerCase().includes(w))) : opts),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [opts, q],
    );
    const exact = opts.some((o) => o.label.toLowerCase() === q || fullText(o).toLowerCase() === q);
    const canCreate = allowCreate && q !== '' && !exact;
    // Tartib: avval "qo'shish" (agar bor bo'lsa), keyin mos variantlar.
    const items: (SearchOption & { create?: boolean })[] = [...(canCreate ? [{ value: query.trim(), label: query.trim(), create: true }] : []), ...filtered];
    const current = opts.find((o) => o.value === value);
    const display = current ? fullText(current) : value;

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent | TouchEvent) => {
            if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', close);
        document.addEventListener('touchstart', close);
        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('touchstart', close);
        };
    }, [open]);

    useEffect(() => setActive(0), [q, open]);
    useEffect(() => {
        listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    const pick = (name: string) => {
        onChange(name);
        setOpen(false);
        setQuery('');
    };

    const onKey = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, items.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (items[active]) pick(items[active].value);
        } else if (e.key === 'Escape') {
            setOpen(false);
        }
    };

    return (
        <div ref={root} className={cx('relative', className)}>
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className={cx(
                    'flex h-10 w-full items-center gap-2 rounded-lg border bg-white px-3 text-left text-sm shadow-2xs dark:bg-slate-950',
                    invalid ? 'border-red-500' : 'border-slate-300 dark:border-slate-700',
                    open && 'border-amber-500 ring-2 ring-amber-500/30',
                )}
            >
                <span className={cx('min-w-0 flex-1 truncate', value ? 'text-slate-900 dark:text-white' : 'text-slate-400')}>{display || placeholder}</span>
                {value && (
                    <span
                        role="button"
                        tabIndex={-1}
                        aria-label="Tozalash"
                        onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            onChange('');
                        }}
                        className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                    >
                        <X className="size-3.5" />
                    </span>
                )}
                <ChevronDown className={cx('size-4 shrink-0 text-slate-400 transition', open && 'rotate-180')} />
            </button>

            {open && (
                // Field <label> ichida: bo'sh joyga bosish trigger'ni qayta bosmasin.
                <div
                    onClick={(e) => e.preventDefault()}
                    className="absolute inset-x-0 top-full z-40 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
                >
                    <div className="flex items-center gap-2 border-b border-slate-100 px-3 dark:border-slate-800">
                        <Search className="size-4 shrink-0 text-slate-400" />
                        <input
                            autoFocus
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={onKey}
                            placeholder={allowCreate ? 'Qidirish yoki yangisini yozish…' : 'Qidirish…'}
                            className="h-10 w-full border-0 bg-transparent p-0 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-0 focus:outline-none dark:text-white"
                        />
                    </div>
                    <div ref={listRef} className="max-h-60 overflow-y-auto py-1">
                        {items.length === 0 && <div className="px-3 py-2 text-sm text-slate-400">Hech narsa topilmadi</div>}
                        {items.map((item, i) => (
                            <button
                                key={(item.create ? '+' : '') + item.value}
                                type="button"
                                data-idx={i}
                                onMouseEnter={() => setActive(i)}
                                onClick={() => pick(item.value)}
                                className={cx(
                                    'flex w-full items-center gap-2 px-3 py-2 text-left text-sm',
                                    i === active ? 'bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200' : 'text-slate-700 dark:text-slate-200',
                                )}
                            >
                                {item.create ? (
                                    <>
                                        <Plus className="size-4 shrink-0 text-amber-600" />
                                        <span>
                                            «<b>{item.label}</b>» qo'shish
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <span className="min-w-0 flex-1 truncate">
                                            {item.group && <span className="text-slate-400">{item.group} </span>}
                                            {item.label}
                                        </span>
                                        {item.value.toLowerCase() === value.toLowerCase() && <Check className="size-4 shrink-0 text-amber-600" />}
                                    </>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
