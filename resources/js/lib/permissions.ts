import { usePage } from '@inertiajs/react';

/** Spatie permission'lari Inertia shared props'da keladi. */
export function useCan() {
    const { auth } = usePage().props;
    const permissions = auth.permissions ?? [];
    return (permission: string) => permissions.includes(permission);
}

export function useRole() {
    return usePage().props.auth.user?.role ?? null;
}
