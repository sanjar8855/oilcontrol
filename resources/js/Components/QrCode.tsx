import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/** Matndan QR-kod rasmini chizadi (Telegram deep-link uchun). */
export default function QrCode({ value, size = 220 }: { value: string; size?: number }) {
    const [src, setSrc] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        QRCode.toDataURL(value, { width: size, margin: 1 })
            .then((url) => !cancelled && setSrc(url))
            .catch(() => !cancelled && setSrc(null));
        return () => {
            cancelled = true;
        };
    }, [value, size]);

    if (!src) return <div className="animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" style={{ width: size, height: size }} />;

    return <img src={src} width={size} height={size} alt="QR kod" className="rounded-lg bg-white p-2" />;
}
