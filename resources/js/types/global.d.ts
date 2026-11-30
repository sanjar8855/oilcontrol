import type { AxiosInstance } from 'axios';
import type { SharedProps } from './index';

/**
 * Ziggy'ning `@routes` blade direktivi global `route()` funksiyasini e'lon qiladi.
 * Shu yerda uning minimal tipini beramiz.
 */
type RouteParams = Record<string, unknown> | string | number | (string | number)[] | undefined;

interface ZiggyRouter {
    current(name?: string, params?: RouteParams): boolean;
    has(name: string): boolean;
    params: Record<string, string>;
}

declare global {
    interface Window {
        axios: AxiosInstance;
        Telegram?: {
            WebApp: {
                initData: string;
                ready(): void;
                expand(): void;
                colorScheme?: 'light' | 'dark';
                BackButton?: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
            };
        };
    }

    function route(): ZiggyRouter;
    function route(name: string, params?: RouteParams, absolute?: boolean): string;
}

declare module '@inertiajs/core' {
    interface PageProps extends SharedProps {}
}

export {};
