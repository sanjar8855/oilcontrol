import axios from 'axios';

export const tg = window.Telegram?.WebApp;

/** Mini App API: har so'rovda Telegram initData yuboriladi (server VerifyTelegramInitData bilan tekshiradi). */
const api = axios.create({
    baseURL: '/api/miniapp',
    headers: { 'X-Telegram-Init-Data': tg?.initData ?? '' },
});

export default api;

export interface GarageVehicle {
    id: number;
    make: string;
    model: string | null;
    plate_number: string | null;
    year: number | null;
    last_service_date: string | null;
    last_service_km: number | null;
    last_service_type: string | null;
    next_service_km: number | null;
    next_service_date: string | null;
    days_remaining: number | null;
}

export interface GarageClient {
    id: number;
    name: string;
    workshop_name: string | null;
    workshop_phone: string | null;
    debt: number;
    cashback_balance: number;
    cashback_percent: number;
    cashback_history: { id: number; type: 'earn' | 'spend'; amount: number; date: string | null }[];
    vehicles: GarageVehicle[];
}

export interface VehicleHistory {
    vehicle: { id: number; make: string; model: string | null; plate_number: string | null; year: number | null };
    workshop_name: string | null;
    history: {
        id: number;
        service_date: string | null;
        service_type: string;
        odometer_reading: number;
        /** null — "faqat savdo" (dolivka), keyingi servis belgilanmagan */
        next_service_km: number | null;
        total_amount: number;
        paid_amount: number;
        remaining_amount: number;
        payment_status: 'paid' | 'partial' | 'unpaid';
        notes: string | null;
    }[];
}
