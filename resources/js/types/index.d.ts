/**
 * Laravel modellari va Inertia shared props uchun tiplar.
 * Decimal ustunlar Laravel'dan string ("12.50") bo'lib keladi — shu sabab `Num` turi.
 */

export type Num = number | string;
export type ID = number;
export type Role = 'superadmin' | 'director' | 'manager' | 'employee';
export type Locale = 'uz' | 'ru';
export type PaymentStatus = 'paid' | 'partial' | 'unpaid';
export type PaymentMethod = 'cash' | 'card' | 'click' | 'payme' | 'transfer' | 'other';

export interface User {
    id: ID;
    name: string;
    email: string | null;
    phone: string | null;
    phone_secondary?: string | null;
    role: Role | null;
    branch_id: ID | null;
    branch?: Branch | null;
    salary?: Num | null;
    hire_date?: string | null;
    position?: string | null;
    employment_status?: 'active' | 'on_leave' | 'terminated';
    address?: string | null;
    locale?: Locale;
    telegram_chat_id?: string | null;
    telegram_verified_at?: string | null;
    created_at?: string;
    roles?: { id: ID; name: Role }[];
}

export interface Workshop {
    id: ID;
    user_id: ID;
    name: string;
    owner_name: string | null;
    phone: string;
    email: string | null;
    address: string | null;
    subscription_plan: string;
    subscription_expires_at: string | null;
    trial_ends_at: string | null;
    is_active: boolean;
    onboarding_step?: string | null;
    limits_override?: Record<string, number | null> | null;
    created_at?: string;
    user?: User;
}

export interface Branch {
    id: ID;
    workshop_id: ID;
    name: string;
    code: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    is_active: boolean;
}

export interface Client {
    id: ID;
    workshop_id: ID;
    branch_id: ID | null;
    name: string;
    phone: string;
    email: string | null;
    notes: string | null;
    telegram_id: string | null;
    telegram_link_token: string | null;
    telegram_linked_at: string | null;
    locale: Locale | null;
    created_at: string;
    vehicles?: Vehicle[];
    vehicles_count?: number;
    branch?: Branch | null;
}

export interface Vehicle {
    id: ID;
    client_id: ID;
    make: string;
    model: string | null;
    year: number | null;
    plate_number: string | null;
    vin: string | null;
    avg_monthly_km: number | null;
    client?: Client;
    latest_service?: ServiceLog | null;
    service_logs?: ServiceLog[];
}

export interface ManualItem {
    name: string;
    quantity: Num;
    unit_price: Num;
    total_price: Num;
}

export interface ServiceLog {
    id: ID;
    vehicle_id: ID;
    branch_id: ID | null;
    service_date: string;
    odometer_reading: number;
    next_service_km: number;
    avg_monthly_km: number | null;
    service_type: string;
    cost: Num | null;
    labor_cost: Num | null;
    payment_type: 'cash' | 'credit' | 'installment';
    payment_status: PaymentStatus;
    paid_amount: Num;
    remaining_amount: Num;
    due_date: string | null;
    discount_amount: Num;
    discount_percentage: Num;
    total_amount: Num | null;
    currency: 'UZS' | 'USD';
    notes: string | null;
    manual_items: ManualItem[] | null;
    vehicle?: Vehicle;
    branch?: Branch | null;
    products?: (Product & { pivot: { quantity: Num; unit_price: Num; total_price: Num } })[];
    payments?: Payment[];
    reminders?: Reminder[];
    created_at?: string;
}

export interface Payment {
    id: ID;
    service_log_id: ID;
    amount: Num;
    currency: string;
    payment_date: string;
    payment_method: PaymentMethod;
    notes: string | null;
    user?: User | null;
    service_log?: ServiceLog;
}

export interface Reminder {
    id: ID;
    service_log_id: ID;
    scheduled_date: string;
    sent_at: string | null;
    status: 'pending' | 'sent' | 'failed';
    notification_type: string;
    message: string | null;
}

export interface Category {
    id: ID;
    workshop_id: ID;
    name: string;
    type: 'product' | 'expense';
    slug: string | null;
    description: string | null;
    icon: string | null;
    is_active: boolean;
    products_count?: number;
}

export interface Supplier {
    id: ID;
    workshop_id: ID;
    name: string;
    phone: string | null;
    contact_person: string | null;
    address: string | null;
    notes: string | null;
    is_active: boolean;
    products_count?: number;
}

export interface Product {
    id: ID;
    workshop_id: ID;
    branch_id: ID | null;
    category_id: ID | null;
    supplier_id: ID | null;
    global_product_id: ID | null;
    name: string;
    sku: string | null;
    barcode: string | null;
    description: string | null;
    unit: string;
    currency: 'UZS' | 'USD';
    purchase_price: Num | null;
    selling_price: Num | null;
    purchase_price_usd: Num | null;
    purchase_price_uzs: Num | null;
    selling_price_usd: Num | null;
    selling_price_uzs: Num | null;
    exchange_rate: Num | null;
    is_consignment: boolean;
    consignment_percentage: Num | null;
    stock_quantity: Num;
    min_stock_level: Num;
    is_active: boolean;
    track_inventory: boolean;
    category?: Category | null;
    supplier?: Supplier | null;
    branch?: Branch | null;
}

export interface Expense {
    id: ID;
    workshop_id: ID;
    branch_id: ID | null;
    category: string;
    title: string;
    description: string | null;
    amount: Num;
    expense_date: string;
    payment_method: string | null;
    receipt_number: string | null;
    branch?: Branch | null;
}

export interface Salary {
    id: ID;
    user_id: ID;
    amount: Num;
    month: string;
    payment_date: string;
    payment_method: PaymentMethod;
    bonus: Num;
    deduction: Num;
    notes: string | null;
    user?: User;
    paid_by_user?: User | null;
    paidBy?: User | null;
    branch?: Branch | null;
}

export interface CarMakeOption {
    value: string;
    label: string;
}

export interface CarMakeGroup {
    label: string;
    options: CarMakeOption[];
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
}

export interface Subscription {
    active: boolean;
    onTrial: boolean;
    daysRemaining: number | null;
    plan: string;
}

export type Translations = Record<string, unknown>;

export interface SharedProps {
    auth: {
        user: User | null;
        permissions: string[];
    };
    activeWorkshop: { id: ID; name: string } | null;
    workshop: { id: ID; name: string } | null;
    branch: { id: ID; name: string } | null;
    subscription: Subscription | null;
    flash: { success?: string | null; error?: string | null };
    locale: Locale;
    translations: Translations;
    errors: Record<string, string>;
    [key: string]: unknown;
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & SharedProps;
