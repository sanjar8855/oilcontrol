import type { ReactNode } from 'react';

/**
 * Brend kartochkasi. Logotip joyi hozircha bosh harf; keyinroq brendga rasm
 * qo'shilsa — `logo` ga URL berish kifoya.
 */
export default function BrandTile({
    name,
    count,
    logo,
    inactive,
    onClick,
    actions,
}: {
    name: string;
    count: number;
    logo?: string | null;
    inactive?: boolean;
    onClick: () => void;
    actions?: ReactNode;
}) {
    return (
        <div className="group relative">
            <button
                type="button"
                onClick={onClick}
                className="flex w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:border-amber-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
                <span className="mb-2 flex size-12 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-lg font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {logo ? <img src={logo} alt={name} className="size-full object-contain" /> : name.trim().charAt(0).toUpperCase()}
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{name}</span>
                <span className={`mt-1 text-xs ${count ? 'text-slate-500' : 'text-slate-400 italic'}`}>{count ? `${count} ta mahsulot` : "mahsulot yo'q"}</span>
                {inactive && <span className="mt-1 text-[10px] font-semibold text-red-500 uppercase">nofaol</span>}
            </button>
            {actions && <div className="absolute top-1.5 right-1.5 flex gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">{actions}</div>}
        </div>
    );
}
