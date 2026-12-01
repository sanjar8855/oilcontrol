import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ForbiddenError, RedirectError, firstError, page, send, type SendResult } from './http';
import { useEntry, useNav } from './nav';
import { isOnboardingPath, resolvePath } from './paths';
import { useSession } from './session';
import { haptic } from './telegram';

/* ---------- Toast ---------- */

export interface ToastApi {
    show: (text: string, tone?: 'ok' | 'error') => void;
}
export const ToastContext = createContext<ToastApi>({ show: () => {} });
export const useToast = () => useContext(ToastContext);

/* ---------- Sahifa ma'lumoti ---------- */

export interface PageState<P> {
    data: P | null;
    loading: boolean;
    error: 'forbidden' | 'network' | null;
    reload: () => void;
}

/**
 * Inertia sahifa props'ini yuklaydi. Ekran qayta tepaga chiqqanda (rev oshganda)
 * eski ma'lumotni ko'rsatib turgan holda jimgina yangilaydi.
 */
export function usePage<P>(url: string | null, params?: Record<string, unknown>): PageState<P> {
    const entry = useEntry();
    const [state, setState] = useState<{ data: P | null; loading: boolean; error: PageState<P>['error'] }>({ data: null, loading: true, error: null });
    const [tick, setTick] = useState(0);
    const key = url + JSON.stringify(params ?? {});

    useEffect(() => {
        if (!url) return;
        let alive = true;
        setState((s) => ({ ...s, loading: true }));
        page<P>(url, params)
            .then((data) => alive && setState({ data, loading: false, error: null }))
            .catch((e) => {
                if (!alive || e instanceof RedirectError) return;
                setState((s) => ({ ...s, loading: false, error: e instanceof ForbiddenError ? 'forbidden' : 'network' }));
            });
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, entry.rev, tick]);

    return { ...state, reload: () => setTick((t) => t + 1) };
}

/* ---------- Forma ---------- */

export interface FormApi<T> {
    data: T;
    set: <K extends keyof T>(key: K, value: T[K]) => void;
    setData: (fn: (d: T) => T) => void;
    errors: Record<string, string>;
    setErrors: (e: Record<string, string>) => void;
    processing: boolean;
    submit: (method: 'post' | 'put' | 'patch' | 'delete', url: string, payload?: unknown) => Promise<SendResult | null>;
}

export function useForm<T extends Record<string, unknown>>(initial: T): FormApi<T> {
    const [data, setDataState] = useState<T>(initial);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);
    const busy = useRef(false);
    const toast = useToast();

    const submit = useCallback(
        async (method: 'post' | 'put' | 'patch' | 'delete', url: string, payload?: unknown) => {
            if (busy.current) return null;
            busy.current = true;
            setProcessing(true);
            const res = await send(method, url, payload ?? data);
            busy.current = false;
            setProcessing(false);
            setErrors(res.errors);
            if (!res.ok) {
                haptic('error');
                const msg = firstError(res);
                if (msg) toast.show(msg, 'error');
                // Birinchi xato maydoniga aylantiramiz
                setTimeout(() => document.querySelector('main > div:not([hidden]) .text-red-600, .fixed .text-red-600')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
            }
            return res;
        },
        [data, toast],
    );

    return {
        data,
        set: (key, value) => setDataState((d) => ({ ...d, [key]: value })),
        setData: (fn) => setDataState(fn),
        errors,
        setErrors,
        processing,
        submit,
    };
}

/* ---------- Saqlashdan keyingi navigatsiya ---------- */

/**
 * Server redirect'iga qarab ekranni almashtiradi: stekda bo'lsa unga qaytadi,
 * bo'lmasa joriy ekranni almashtiradi. O'quv sikliga redirect — sessiyani yangilaydi.
 */
export function useAfterSave() {
    const nav = useNav();
    const toast = useToast();
    const { refresh } = useSession();

    return useCallback(
        (res: SendResult | null, fallback: 'pop' | 'stay' = 'pop') => {
            if (!res || !res.ok) return false;
            haptic('success');
            if (res.flash?.success) toast.show(res.flash.success);
            if (res.redirect && isOnboardingPath(res.redirect)) {
                void refresh();
                return true;
            }
            const target = res.redirect ? resolvePath(res.redirect) : null;
            if (target && !nav.popTo(target.name, target.params)) {
                nav.replace(target.name, target.params);
            } else if (!target && fallback === 'pop') {
                nav.pop();
            }
            return true;
        },
        [nav, toast, refresh],
    );
}

/** Tasdiqlab o'chirish yoki boshqa bir martalik amal. */
export function useAction() {
    const toast = useToast();
    const after = useAfterSave();
    return useCallback(
        async (method: 'post' | 'put' | 'patch' | 'delete', url: string, data?: unknown, fallback: 'pop' | 'stay' = 'pop') => {
            const res = await send(method, url, data);
            if (!res.ok) {
                haptic('error');
                toast.show(firstError(res) ?? 'Xatolik', 'error');
                return res;
            }
            after(res, fallback);
            return res;
        },
        [toast, after],
    );
}

/* ---------- Sahifalangan ro'yxat ---------- */

export interface Paginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
}

/**
 * Laravel paginator'ini "Yana yuklash" bilan to'playdi. `first` — birinchi sahifaning
 * to'liq props'i (filtrlar, statistikalar uchun).
 */
export function usePaged<T, P>(url: string, params: Record<string, unknown>, pick: (p: P) => Paginator<T>) {
    const entry = useEntry();
    const [first, setFirst] = useState<P | null>(null);
    const [items, setItems] = useState<T[]>([]);
    const [pageNo, setPageNo] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<PageState<P>['error']>(null);
    const [tick, setTick] = useState(0);
    const key = url + JSON.stringify(params);
    const pickRef = useRef(pick);
    pickRef.current = pick;

    useEffect(() => {
        let alive = true;
        setLoading(true);
        page<P>(url, { ...params, page: 1 })
            .then((p) => {
                if (!alive) return;
                const pg = pickRef.current(p);
                setFirst(p);
                setItems(pg.data);
                setPageNo(1);
                setLastPage(pg.last_page);
                setError(null);
            })
            .catch((e) => alive && !(e instanceof RedirectError) && setError(e instanceof ForbiddenError ? 'forbidden' : 'network'))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, entry.rev, tick]);

    const loadMore = () => {
        if (loading || pageNo >= lastPage) return;
        setLoading(true);
        page<P>(url, { ...params, page: pageNo + 1 })
            .then((p) => {
                const pg = pickRef.current(p);
                setItems((prev) => [...prev, ...pg.data]);
                setPageNo(pg.current_page);
                setLastPage(pg.last_page);
            })
            .finally(() => setLoading(false));
    };

    const state: PageState<P> = { data: first, loading, error, reload: () => setTick((t) => t + 1) };
    return { state, items, hasMore: pageNo < lastPage, loading, loadMore };
}
