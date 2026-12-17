import type { Tab } from './nav';

/** Server redirect manzilini ilova ekraniga moslaydi. */
export interface Target {
    name: string;
    params: Record<string, unknown>;
    tab?: Tab;
}

const RULES: [RegExp, string, Tab?][] = [
    [/^\/service-logs\/(\d+)$/, 'serviceShow'],
    [/^\/service-logs$/, 'serviceHome', 'service'],
    [/^\/vehicles\/(\d+)$/, 'vehicleShow'],
    [/^\/vehicles$/, 'vehicles'],
    [/^\/clients\/(\d+)$/, 'clientShow'],
    [/^\/clients$/, 'clients', 'clients'],
    [/^\/payments\/(\d+)$/, 'paymentShow'],
    [/^\/payments$/, 'payments'],
    [/^\/products\/catalog$/, 'catalog'],
    [/^\/products\/(\d+)$/, 'productShow'],
    [/^\/products$/, 'products', 'products'],
    [/^\/inventories\/(\d+)$/, 'inventoryShow'],
    [/^\/inventories$/, 'inventories'],
    [/^\/categories(?:\/\d+)?$/, 'categories'],
    [/^\/suppliers\/(\d+)$/, 'supplierShow'],
    [/^\/suppliers$/, 'suppliers'],
    [/^\/expenses$/, 'expenses'],
    [/^\/salaries\/(\d+)$/, 'salaryShow'],
    [/^\/salaries$/, 'salaries'],
    [/^\/users\/(\d+)$/, 'userShow'],
    [/^\/users$/, 'users'],
    [/^\/branches$/, 'branches'],
    [/^\/workshop-settings$/, 'workshopSettings'],
    [/^\/car-makes$/, 'carMakes'],
    [/^\/global-categories$/, 'globalCatalog'],
    [/^\/profile$/, 'profile'],
];

export function resolvePath(path: string): Target | null {
    const clean = path.split('?')[0].replace(/\/$/, '') || '/';
    for (const [re, name, tab] of RULES) {
        const m = re.exec(clean);
        if (m) return { name, params: m[1] ? { id: Number(m[1]) } : {}, tab };
    }
    return null;
}

export const isOnboardingPath = (path: string) => path.startsWith('/onboarding');
