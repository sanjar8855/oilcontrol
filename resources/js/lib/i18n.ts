import { usePage } from '@inertiajs/react';
import { useCallback } from 'react';

/**
 * lang/{locale}/app.php dan Inertia orqali kelgan tarjimalar.
 * Ishlatish: const t = useT(); t('nav.dashboard'); t('subscription.trial_ending', { days: 3 })
 * Kalit topilmasa — `fallback` (berilgan bo'lsa) yoki kalitning o'zi qaytadi.
 */
export function useT() {
    const { translations } = usePage().props;

    return useCallback(
        (key: string, replacements: Record<string, string | number> = {}, fallback?: string): string => {
            const value = key
                .split('.')
                .reduce<unknown>((acc, part) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[part] : undefined), translations);

            if (typeof value !== 'string') return fallback ?? key;

            return Object.entries(replacements).reduce(
                (text, [search, replacement]) => text.replace(`:${search}`, String(replacement)),
                value,
            );
        },
        [translations],
    );
}
