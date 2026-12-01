import axios, { AxiosError, type AxiosRequestConfig } from 'axios';

/**
 * Mavjud web route'larga "Inertia ko'prigi" orqali murojaat (server: StaffAppBridge).
 * CSRF — XSRF-TOKEN cookie orqali (axios avtomatik qo'yadi).
 */
export const client = axios.create({
    headers: { 'X-Staff-App': '1', 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
});

export interface InertiaPage<P> {
    component: string;
    props: P;
    url: string;
}

export interface SendResult {
    ok: boolean;
    redirect?: string;
    flash?: { success?: string | null; error?: string | null };
    errors: Record<string, string>;
    message?: string;
}

export class ForbiddenError extends Error {}
export class RedirectError extends Error {
    constructor(public redirect: string) {
        super(`redirect:${redirect}`);
    }
}

type Handlers = { reauth: () => Promise<boolean>; onRedirect: (path: string) => boolean };
let handlers: Handlers = { reauth: async () => false, onRedirect: () => false };
export const setHttpHandlers = (h: Handlers) => (handlers = h);

let reauthing: Promise<boolean> | null = null;

async function request<T>(config: AxiosRequestConfig, retried = false): Promise<T> {
    try {
        const res = await client.request<T>(config);
        return res.data;
    } catch (e) {
        const err = e as AxiosError;
        const status = err.response?.status;
        if ((status === 401 || status === 419) && !retried) {
            reauthing ??= handlers.reauth().finally(() => (reauthing = null));
            if (await reauthing) return request<T>(config, true);
        }
        throw e;
    }
}

/** GET sahifa props'i. Server redirect qilsa (masalan o'quv sikli) — global ishlov va RedirectError. */
export async function page<P>(url: string, params?: Record<string, unknown>): Promise<P> {
    try {
        const data = await request<Partial<InertiaPage<P>> & { redirect?: string }>({ method: 'get', url, params });
        if (data?.redirect && !data.component) {
            handlers.onRedirect(data.redirect);
            throw new RedirectError(data.redirect);
        }
        return data.props as P;
    } catch (e) {
        if ((e as AxiosError).response?.status === 403) throw new ForbiddenError();
        throw e;
    }
}

/** Oddiy JSON endpointlar (vehicles.search, car-model-info). */
export function json<T>(url: string, params?: Record<string, unknown>): Promise<T> {
    return request<T>({ method: 'get', url, params });
}

/** Yozish amali. Hech qachon validatsiya uchun throw qilmaydi — natijani qaytaradi. */
export async function send(method: 'post' | 'put' | 'patch' | 'delete', url: string, data?: unknown): Promise<SendResult> {
    try {
        const res = await request<{ redirect?: string; flash?: SendResult['flash']; errors?: Record<string, string> }>({ method, url, data });
        const errors = res?.errors ?? {};
        return {
            ok: !res?.flash?.error && Object.keys(errors).length === 0,
            redirect: res?.redirect,
            flash: res?.flash,
            errors,
        };
    } catch (e) {
        const err = e as AxiosError<{ message?: string; errors?: Record<string, string | string[]>; flash?: SendResult['flash']; redirect?: string }>;
        const body = err.response?.data;
        const status = err.response?.status;
        if (status === 422 && body) {
            const errors = Object.fromEntries(Object.entries(body.errors ?? {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
            return { ok: false, errors, flash: body.flash, redirect: body.redirect };
        }
        const message =
            status === 403
                ? "Bu amal uchun ruxsat yo'q"
                : status === 419
                  ? 'Sessiya tugadi, qaytadan urinib ko\'ring'
                  : body?.message || "Bog'lanishda xatolik. Internetni tekshiring.";
        return { ok: false, errors: {}, message };
    }
}

/** Natijadagi birinchi xato xabari (umumiy ko'rsatish uchun). */
export function firstError(r: SendResult): string | null {
    return r.message || r.flash?.error || r.errors.error || Object.values(r.errors)[0] || null;
}
