import { router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/**
 * Ro'yxat sahifalari uchun qidiruv: yozish to'xtagach URL'dagi `?search=` ni yangilaydi
 * (boshqa filtrlar saqlanadi, sahifa holati va skroll joyida qoladi).
 */
export default function SearchInput({
    value,
    placeholder = 'Qidirish…',
    param = 'search',
    className,
}: {
    value?: string | null;
    placeholder?: string;
    param?: string;
    className?: string;
}) {
    const [text, setText] = useState(value ?? '');
    const first = useRef(true);

    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const timer = window.setTimeout(() => {
            const url = new URL(window.location.href);
            if (text.trim()) url.searchParams.set(param, text.trim());
            else url.searchParams.delete(param);
            url.searchParams.delete('page');
            router.get(url.pathname + url.search, {}, { preserveState: true, preserveScroll: true, replace: true });
        }, 350);
        return () => window.clearTimeout(timer);
    }, [text, param]);

    return (
        <div className={`relative ${className ?? 'w-full sm:w-72'}`}>
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
            <input
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={placeholder}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-8 pl-9 text-sm placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
            {text && (
                <button type="button" onClick={() => setText('')} className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-700" aria-label="Tozalash">
                    <X className="size-4" />
                </button>
            )}
        </div>
    );
}
