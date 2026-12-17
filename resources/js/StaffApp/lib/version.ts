/**
 * Yangi deploy'ni aniqlash. "Yangilash" tugmasi faqat ekran ma'lumotini qayta oladi —
 * JS bundle esa eski qoladi (Telegram webview ilova yopilmaguncha sahifani qayta yuklamaydi).
 * Shuning uchun serverdagi build versiyasi (Vite manifest hash) joriysidan farq qilsa,
 * sahifani to'liq qayta yuklaymiz.
 */
const current = document.querySelector<HTMLMetaElement>('meta[name="app-version"]')?.content ?? '';

let checking: Promise<boolean> | null = null;

/** Yangi versiya bo'lsa sahifani qayta yuklaydi va true qaytaradi. */
export function reloadIfOutdated(): Promise<boolean> {
    if (!current) return Promise.resolve(false);
    checking ??= (async () => {
        try {
            const res = await fetch(`/staff?v=${Date.now()}`, { cache: 'no-store', credentials: 'same-origin' });
            const html = await res.text();
            const latest = html.match(/<meta name="app-version" content="([^"]*)"/)?.[1];
            if (latest && latest !== current) {
                window.location.reload();
                return true;
            }
        } catch {
            // tarmoq xatosi — oddiy yangilash bilan davom etamiz
        }
        return false;
    })().finally(() => (checking = null));
    return checking;
}
