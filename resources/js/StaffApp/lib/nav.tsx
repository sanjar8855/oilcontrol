import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

export type Tab = 'products' | 'clients' | 'service' | 'reports' | 'more';

export interface Entry {
    key: number;
    name: string;
    params: Record<string, unknown>;
    /** Ekran yana tepaga chiqqanda oshadi — ma'lumot qayta yuklanadi. */
    rev: number;
}

export const ROOTS: Record<Tab, string> = {
    products: 'products',
    clients: 'clients',
    service: 'serviceHome',
    reports: 'reports',
    more: 'more',
};

interface NavState {
    tab: Tab;
    stacks: Record<Tab, Entry[]>;
}

export interface Nav {
    tab: Tab;
    stacks: Record<Tab, Entry[]>;
    push: (name: string, params?: Record<string, unknown>) => void;
    replace: (name: string, params?: Record<string, unknown>) => void;
    pop: () => void;
    /** Stekda shunday ekran bo'lsa — unga qaytadi (true), bo'lmasa false. */
    popTo: (name: string, params?: Record<string, unknown>) => boolean;
    setTab: (tab: Tab) => void;
    reset: (tab?: Tab) => void;
    /** Joriy ekran ma'lumotini qayta yuklaydi (forma holati saqlanadi). */
    refresh: () => void;
}

const NavContext = createContext<Nav | null>(null);
export const EntryContext = createContext<Entry | null>(null);

let seq = 1;
const entry = (name: string, params: Record<string, unknown> = {}): Entry => ({ key: seq++, name, params, rev: 0 });
const initialStacks = (): Record<Tab, Entry[]> =>
    Object.fromEntries((Object.keys(ROOTS) as Tab[]).map((t) => [t, [entry(ROOTS[t])]])) as Record<Tab, Entry[]>;

const sameParams = (a: Record<string, unknown>, b: Record<string, unknown>) =>
    String(a.id ?? '') === String(b.id ?? '');

export function NavProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<NavState>({ tab: 'service', stacks: initialStacks() });
    const ref = useRef(state);
    ref.current = state;

    const update = useCallback((fn: (stack: Entry[]) => Entry[]) => {
        setState((s) => ({ ...s, stacks: { ...s.stacks, [s.tab]: fn(s.stacks[s.tab]) } }));
        window.scrollTo(0, 0);
    }, []);

    const bumpTop = (stack: Entry[]) => stack.map((e, i) => (i === stack.length - 1 ? { ...e, rev: e.rev + 1 } : e));

    const nav = useMemo<Nav>(
        () => ({
            tab: state.tab,
            stacks: state.stacks,
            push: (name, params) => update((st) => [...st, entry(name, params)]),
            replace: (name, params) => update((st) => [...st.slice(0, -1), entry(name, params)]),
            pop: () => update((st) => (st.length > 1 ? bumpTop(st.slice(0, -1)) : st)),
            popTo: (name, params = {}) => {
                const st = ref.current.stacks[ref.current.tab];
                const idx = st.map((e) => e.name === name && sameParams(e.params, params)).lastIndexOf(true);
                if (idx < 0) return false;
                update((s) => bumpTop(s.slice(0, idx + 1)));
                return true;
            },
            setTab: (tab) =>
                setState((s) =>
                    s.tab === tab
                        ? { ...s, stacks: { ...s.stacks, [tab]: bumpTop(s.stacks[tab].slice(0, 1)) } }
                        : { ...s, tab, stacks: { ...s.stacks, [tab]: bumpTop(s.stacks[tab]) } },
                ),
            reset: (tab) => setState((s) => ({ tab: tab ?? s.tab, stacks: initialStacks() })),
            refresh: () => setState((s) => ({ ...s, stacks: { ...s.stacks, [s.tab]: bumpTop(s.stacks[s.tab]) } })),
        }),
        [state, update],
    );

    return <NavContext.Provider value={nav}>{children}</NavContext.Provider>;
}

export function useNav(): Nav {
    const nav = useContext(NavContext);
    if (!nav) throw new Error('NavContext yo\'q');
    return nav;
}

export function useEntry(): Entry {
    const e = useContext(EntryContext);
    if (!e) throw new Error('EntryContext yo\'q');
    return e;
}
