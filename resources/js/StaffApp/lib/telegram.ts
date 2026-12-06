/** Telegram WebApp API'ning bizga kerakli qismi. */
interface TgButton {
    show(): void;
    hide(): void;
    onClick(cb: () => void): void;
    offClick(cb: () => void): void;
}

interface TgMainButton extends TgButton {
    setParams(p: { text?: string; color?: string; text_color?: string; is_active?: boolean; is_visible?: boolean }): void;
    showProgress(leaveActive?: boolean): void;
    hideProgress(): void;
}

export interface TgWebApp {
    initData: string;
    colorScheme?: 'light' | 'dark';
    ready(): void;
    expand(): void;
    close(): void;
    BackButton?: TgButton;
    MainButton?: TgMainButton;
    HapticFeedback?: { notificationOccurred(t: 'success' | 'error' | 'warning'): void; impactOccurred(s: 'light' | 'medium'): void };
    showConfirm?(message: string, cb: (ok: boolean) => void): void;
    openLink?(url: string): void;
    onEvent?(event: string, cb: () => void): void;
    disableVerticalSwipes?(): void;
}

const webApp: TgWebApp | undefined = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;

/** Ilova haqiqatan Telegram ichida ochilganmi (Safari/PWA'da skript bor, lekin initData bo'sh). */
export const inTelegram = !!webApp?.initData;

/** Faqat Telegram ichida — brauzerda undefined, shuning uchun `tg?.` chaqiruvlari o'z-o'zidan o'chadi. */
export const tg: TgWebApp | undefined = inTelegram ? webApp : undefined;

export const initData = (): string => tg?.initData ?? '';

/** Telegram'ning o'z tasdiqlash oynasi (bo'lmasa — brauzer confirm). */
export function confirmAsk(message: string): Promise<boolean> {
    return new Promise((resolve) => {
        // Faqat haqiqiy Telegram ko'prigi bo'lsa (mobil proxy yoki web/desktop iframe) — aks holda callback hech qachon kelmaydi
        const bridged = 'TelegramWebviewProxy' in window || window.parent !== window;
        if (tg?.showConfirm && bridged) {
            try {
                tg.showConfirm(message, (ok) => resolve(ok));
                return;
            } catch {
                /* eski klient — pastga */
            }
        }
        resolve(window.confirm(message));
    });
}

export function haptic(type: 'success' | 'error' | 'warning'): void {
    try {
        tg?.HapticFeedback?.notificationOccurred(type);
    } catch {
        /* ixtiyoriy */
    }
}

export function applyTheme(): void {
    const dark = tg?.colorScheme ? tg.colorScheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', dark);
}
