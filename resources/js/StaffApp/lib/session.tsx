import { createContext, useContext } from 'react';

export interface StaffSession {
    authenticated: true;
    /** Superadmin: ustaxona nomidan ishlaydi (workshop null bo'lsa — tanlash ekrani). */
    admin: boolean;
    user: { id: number; name: string; phone: string; role: string | null };
    permissions: string[];
    workshop: { id: number; name: string } | null;
    branch: { id: number; name: string } | null;
    subscription: { active: boolean; onTrial: boolean; daysRemaining: number | null; plan: string } | null;
    onboarding_step: 'products' | 'vehicle' | 'sale' | 'result' | null;
    locale: string;
    translations: Record<string, unknown>;
}

interface SessionCtx {
    session: StaffSession;
    refresh: () => Promise<void>;
    logout: () => Promise<void>;
}

export const SessionContext = createContext<SessionCtx | null>(null);

export function useSession(): SessionCtx {
    const ctx = useContext(SessionContext);
    if (!ctx) throw new Error('SessionContext yo\'q');
    return ctx;
}

export function useCan(): (permission: string) => boolean {
    const { session } = useSession();
    return (permission) => session.permissions.includes(permission);
}

/** Saytdagi "director yoki superadmin" — hamma filiallarni ko'ra oladi. */
export function useIsDirector(): boolean {
    const { session } = useSession();
    return session.user.role === 'director' || session.admin;
}
