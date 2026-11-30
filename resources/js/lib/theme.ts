import { useCallback, useEffect, useState } from 'react';

const KEY = 'oilcontrol-theme';

/** Qorong'i/yorug' mavzu. Boshlang'ich holat app.blade.php'dagi inline skript orqali qo'yiladi. */
export function useTheme() {
    const [dark, setDark] = useState(() => typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));

    useEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
    }, [dark]);

    const toggle = useCallback(() => {
        setDark((value) => {
            try {
                localStorage.setItem(KEY, value ? 'light' : 'dark');
            } catch {
                /* localStorage bloklangan bo'lishi mumkin */
            }
            return !value;
        });
    }, []);

    return { dark, toggle };
}
