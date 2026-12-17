import type { Num } from '@/types';

/** Laravel decimal'lari string bo'lib keladi — har doim xavfsiz songa aylantiramiz. */
export function num(value: Num | null | undefined): number {
    if (value === null || value === undefined || value === '') return 0;
    // "300 000" (probel/nbsp bilan) va "1,5" (vergul) ham to'g'ri o'qiladi
    const parsed = typeof value === 'number' ? value : parseFloat(value.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
}

/** Davlat raqami: har doim katta harflarda, probelsiz. */
export const normalizePlate = (value: string) => value.toUpperCase().replace(/\s/g, '');

const groupThousands = (int: string) => int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** 1234567.5 -> "1 234 568" ; decimals > 0 bo'lsa kasr qismi saqlanadi (ortiqcha nollarsiz). */
export function formatNumber(value: Num | null | undefined, decimals = 0): string {
    const n = num(value);
    if (decimals === 0) return groupThousands(Math.round(n).toString());

    const fixed = n.toFixed(decimals).replace(/\.?0+$/, '');
    const [int, frac] = fixed.split('.');
    return frac ? `${groupThousands(int)}.${frac}` : groupThousands(int);
}

export function formatMoney(value: Num | null | undefined, currency: 'UZS' | 'USD' = 'UZS'): string {
    if (currency === 'USD') {
        return `$${num(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `${formatNumber(value)} so'm`;
}

/** Miqdor: 3.75 L, 10 dona */
export function formatQty(value: Num | null | undefined, unit?: string | null): string {
    const text = formatNumber(value, 2);
    return unit ? `${text} ${unit}` : text;
}

export function formatKm(value: Num | null | undefined): string {
    return `${formatNumber(value)} km`;
}

const MONTHS_UZ = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];

/** "2026-11-30" yoki ISO -> "30 noy 2026" (timezone siljishisiz) */
export function formatDate(value: string | null | undefined): string {
    if (!value) return '—';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) return value;
    const [, y, m, d] = match;
    return `${parseInt(d, 10)} ${MONTHS_UZ[parseInt(m, 10) - 1]} ${y}`;
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${formatDate(value.slice(0, 10))}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Bugungi sana Y-m-d (mahalliy vaqt bo'yicha, toISOString UTC'ga siljitib yubormasligi uchun). */
export function today(): string {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function currentMonth(): string {
    return today().slice(0, 7);
}

/** Davlat raqami / telefonni qidirish uchun normallashtirish: "01 A 123 BC" -> "01a123bc" */
export function normalizeSearch(value: string): string {
    return value.toLowerCase().replace(/[\s\-_]/g, '');
}

export function initials(label: string): string {
    const words = label.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '?';
    return words.length >= 2 ? (words[0][0] + words[1][0]).toUpperCase() : label.slice(0, 2).toUpperCase();
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
    cash: 'Naqd',
    card: 'Karta / Terminal',
    click: 'Click',
    payme: 'Payme',
    transfer: "Bank o'tkazma",
    other: 'Boshqa',
    cashback: 'Cashback',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
    paid: "To'langan",
    partial: "Qisman to'langan",
    unpaid: "To'lanmagan",
};

export const ROLE_LABELS: Record<string, string> = {
    superadmin: 'Superadmin',
    director: 'Direktor',
    manager: 'Menejer',
    employee: 'Usta / Sotuvchi',
};

export const PLAN_LABELS: Record<string, string> = {
    trial: 'Sinov',
    free: 'Bepul',
    start: 'Start',
    pro: 'Pro',
    maxsus: 'Maxsus',
    business: 'Biznes',
};

export const EMPLOYMENT_LABELS: Record<string, [string, 'emerald' | 'amber' | 'red']> = {
    active: ['Faol', 'emerald'],
    on_leave: ["Ta'tilda", 'amber'],
    terminated: ["Ishdan bo'shagan", 'red'],
};
