import { PAYMENT_STATUS_LABELS } from '@/lib/format';
import { Badge } from '../ui';

export function statusBadge(status: string | null | undefined) {
    if (!status) return null;
    const tone = status === 'paid' ? 'emerald' : status === 'partial' ? 'amber' : 'red';
    return <Badge tone={tone}>{PAYMENT_STATUS_LABELS[status] ?? status}</Badge>;
}

export const PAYMENT_METHODS: [string, string][] = [
    ['cash', 'Naqd'],
    ['card', 'Karta / Terminal'],
    ['click', 'Click'],
    ['payme', 'Payme'],
    ['transfer', "Bank o'tkazma"],
    ['other', 'Boshqa'],
];

export const vehicleTitle = (v?: { make?: string | null; model?: string | null; plate_number?: string | null } | null) =>
    v ? [v.make, v.model].filter(Boolean).join(' ') + (v.plate_number ? ` · ${v.plate_number}` : '') : '';
