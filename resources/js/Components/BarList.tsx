import type { ReactNode } from 'react';

/**
 * Tartiblangan gorizontal bar ro'yxati (bitta seriya → bitta rang, legendsiz).
 * Qiymat matn rangida yoziladi; bar faqat kattalikni ko'rsatadi. Hover'da to'liq qiymat (title).
 */
export default function BarList({ items, format }: { items: { key: string | number; label: ReactNode; value: number; hint?: ReactNode }[]; format: (value: number) => string }) {
    const max = Math.max(...items.map((i) => i.value), 0);

    if (items.length === 0) return <p className="py-6 text-center text-sm text-slate-500">Ma'lumot yo'q</p>;

    return (
        <ul className="space-y-3">
            {items.map((item) => (
                <li key={item.key} title={`${typeof item.label === 'string' ? item.label : ''} ${format(item.value)}`.trim()}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                        <span className="min-w-0 truncate font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                        <span className="shrink-0 font-mono font-semibold text-slate-900 dark:text-white">
                            {format(item.value)}
                            {item.hint && <span className="ml-1.5 font-normal text-slate-500">{item.hint}</span>}
                        </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${max > 0 ? Math.max(2, (item.value / max) * 100) : 0}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    );
}
