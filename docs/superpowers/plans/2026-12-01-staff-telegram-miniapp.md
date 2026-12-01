# Xodimlar Telegram Mini App — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Director va menejerlar uchun Telegram ichida ochiladigan, pastda 5 tugmali alohida React ilova (`/staff`), saytdagi barcha imkoniyatlar bilan.

**Architecture:** Yangi SPA (`resources/js/StaffApp`) mavjud web route'larga `X-Staff-App: 1` bilan murojaat qiladi. `StaffAppBridge` middleware Inertia javoblarini JSON props'ga, redirect'larni `{redirect, flash, errors}` ga aylantiradi. Auth — web sessiya; `/staff/auth/*` users bot `initData` orqali kiritadi.

**Tech Stack:** Laravel 12, Inertia 2 (server tomoni), Spatie permission, React 19, Tailwind 4, lucide-react, axios, Ziggy.

**Spec:** `docs/superpowers/specs/2026-12-01-owner-telegram-miniapp-design.md`

## Global Constraints

- Pastki panel tartibi: `Mahsulotlar · Ta'minotchilar · [ Xizmat ] · Hisobot · Ko'proq`; ilova Xizmat'da ochiladi.
- initData users bot tokeni (`services.telegram.users_bot_token`) bilan tekshiriladi, max yosh 86400 s.
- Avtomatik kirish: `telegram_chat_id == tg user.id` **va** `telegram_app_active = true`.
- Superadmin ilovaga kirmaydi ("faqat saytda" ekrani).
- Mavjud web kontrollerlarning xatti-harakati o'zgarmaydi (mavjud 145 test yashil qoladi).
- UI matnlari o'zbekcha; mavjud `translations` (props) dagi kalitlar bor joyda ishlatiladi.

## Review Focus

- Sessiya tugagan (419 CSRF / 401) holda saqlash bosilsa — ilova jimgina qayta kiradi va so'rovni bir marta qaytaradi.
- Boshqa userga bog'langan Telegram'dan login — eski user bog'lanishi uziladi; userning eski boshqa chat'iga xabar ketadi.
- Obuna tugagan workshop yozish amali — `CheckSubscription` redirect'i flash `error` sifatida ko'rinadi.
- O'quv sikli davomida istalgan sahifa ochilsa — redirect onboarding ekraniga olib boradi.
- Menejer ruxsati yo'q bo'lim — 403 JSON → "Ruxsat yo'q" ekrani, ilova yiqilmaydi.

---

### Task 1: Ma'lumotlar bazasi + initData verifikatori

**Files:**
- Create: `database/migrations/2026_12_01_000001_add_telegram_app_active_to_users_table.php`
- Create: `app/Support/TelegramInitData.php`
- Modify: `app/Http/Middleware/VerifyTelegramInitData.php` (verifikatorni chaqiradi)
- Modify: `app/Models/User.php` (fillable + cast `telegram_app_active` boolean)
- Test: `tests/Feature/StaffApp/TelegramInitDataTest.php`

**Interfaces:**
- Produces: `TelegramInitData::verify(string $initData, ?string $botToken, int $maxAge = 86400): ?array` → `['id' => string, 'first_name' => ?string, 'username' => ?string]`; test helper `tests/Support/SignsTelegramInitData.php` trait: `signedInitData(string $botToken, int $tgId, ?int $authDate = null): string`.

- [ ] Tests: to'g'ri imzo → id qaytadi; noto'g'ri token → null; eskirgan `auth_date` → null; migratsiya Telegram'i tasdiqlangan mavjud userlarni `true` qiladi.
- [ ] Implement; mavjud mijoz mini app testlari yashil.
- [ ] Commit.

### Task 2: Ro'yxatdan o'tish action'i

**Files:**
- Create: `app/Actions/RegisterWorkshopOwner.php`
- Modify: `app/Http/Controllers/Auth/RegisteredUserController.php`
- Test: `tests/Feature/Auth/RegistrationTest.php` (mavjud) yashil qoladi

**Interfaces:**
- Produces: `RegisterWorkshopOwner::handle(string $name, string $phone, string $password): User` (director roli, Workshop: free, 30 kun, `onboarding_step = products`, `Registered` event).

- [ ] Ko'chirish, testlar yashil, commit.

### Task 3: StaffAppBridge middleware

**Files:**
- Create: `app/Http/Middleware/StaffAppBridge.php`
- Modify: `bootstrap/app.php` (web append ro'yxatida `SetLocale` dan keyin, `HandleInertiaRequests` dan oldin)
- Test: `tests/Feature/StaffApp/BridgeTest.php`

**Behavior (header `X-Staff-App: 1` bo'lsa):** request'ga `X-Inertia: true`, `X-Inertia-Version: app(HandleInertiaRequests::class)->version($request)`, `Accept: application/json`. Javob `RedirectResponse` bo'lsa → `JsonResponse` `{redirect: <path+query>, flash: {success, error}, errors: {field: firstMessage}}` (session'dan `pull`), status 200 (errors bo'sh bo'lmasa 422). Header bo'lmasa — hech narsa o'zgarmaydi.

- [ ] Tests: GET `/service-logs` header bilan → JSON `component === 'ServiceLogs/Index'` va `props.serviceLogs`; POST validatsiya xatosi → 422 `errors`; muvaffaqiyatli POST (masalan expense) → `redirect` va `flash.success`; headersiz → odatdagi 302.
- [ ] Implement, commit.

### Task 4: Staff auth endpointlari

**Files:**
- Create: `app/Http/Controllers/StaffApp/AuthController.php`, `app/Services/TelegramAccountLinker.php`, `app/Support/StaffSessionPayload.php`
- Modify: `routes/web.php` (`GET /staff` → view `staffapp`; `POST /staff/auth/{telegram,login,register,logout}` names `staff.auth.*`)
- Modify: `app/Http/Middleware/EnsureOnboardingComplete.php`, `CheckSubscription.php` allowlist'ga `staff.*`
- Test: `tests/Feature/StaffApp/AuthTest.php`

**Interfaces:**
- `TelegramAccountLinker::link(User $user, string $telegramId): void` — shu chat'ga bog'langan boshqa userlarni uzadi (`chat_id=null, verified_at=null, app_active=false`); userning eski boshqa chat'iga users bot orqali "Akkauntingizga boshqa Telegram'dan kirildi" yuboradi; `chat_id`, `verified_at ??= now()`, `app_active = true`.
- `StaffSessionPayload::for(User $user): array` → `{authenticated: true, user:{id,name,phone,role}, permissions: string[], workshop:{id,name}|null, branch, subscription:{active,onTrial,daysRemaining,plan}|null, onboarding_step: ?string, locale, translations}`.
- Endpointlar (har biri `initData` maydonini talab qiladi, noto'g'ri → 401):
  - `telegram` → bog'langan va aktiv user bo'lsa login + payload; aks holda `{authenticated:false}` (oldingi sessiya logout).
  - `login` (`phone`, `password`; `LoginRequest` throttle) → link + payload; superadmin → 403 `{reason:'superadmin'}`.
  - `register` (`name`, `phone` unique, `password` confirmed) → `RegisterWorkshopOwner` + link + login + payload.
  - `logout` → `telegram_app_active=false`, sessiya invalidate → `{ok:true}`.

- [ ] Tests: avto-kirish; aktiv emas → false; login bog'laydi; boshqa userdan ko'chiradi va eski chat'ga xabar (Http::fake); register workshop yaratadi va tasdiqlangan; logout xabarnoma kanalini saqlaydi; superadmin 403; yomon imzo 401.
- [ ] Implement, commit.

### Task 5: SPA asosi (shell, auth ekranlari, http, router)

**Files:**
- Create: `resources/views/staffapp.blade.php` (`@routes`, telegram-web-app.js, csrf meta, `@vite`), `resources/js/staffapp.tsx`
- Create: `resources/js/StaffApp/App.tsx`, `lib/telegram.ts`, `lib/http.ts`, `lib/nav.tsx`, `lib/session.tsx`, `ui.tsx`, `screens/Auth.tsx`, `screens/Forbidden.tsx`
- Modify: `vite.config.ts` input

**Interfaces:**
- `http.page<P>(url: string, params?): Promise<{component: string; props: P}>`; `http.send(method, url, data?): Promise<SendResult>` where `SendResult = {redirect?: string; flash?: {success?: string; error?: string}; errors?: Record<string,string>}`; 401/419 → `session.reauth()` va bir marta takrorlash.
- `nav`: tab'lar `products | suppliers | service | reports | more`, har tabda stek; `push(screen, params)`, `pop()`, `replace()`; Telegram `BackButton` stek chuqurligiga bog'langan. Redirect `path` → `routeToScreen(path)` xaritasi.
- `ui.tsx`: `Screen`, `Section`, `Row`, `Field`/`Input`/`Select`/`Textarea`, `Button`, `Empty`, `Loading`, `Toast`, `useMainButton(label, onClick, enabled)`.

- [ ] `npm run build` xatosiz; brauzerda Telegram'siz ochilsa "Faqat Telegram ichida" ekrani.
- [ ] Commit.

### Task 6: O'quv sikli ekranlari

Onboarding props (`Onboarding/Products|Vehicle|Sale|Result`) asosida 4 ekran; har birida "O'tkazib yuborish" (`POST onboarding.skip`). Sotuv ekrani Task 7 dagi servis formasidan foydalanadi. Commit.

### Task 7: Xizmat bo'limi

Ro'yxat (`service-logs.index`, sahifalash), ko'rish (`service-logs.show`, to'lov qo'shish `payments.store`), tahrirlash (`service-logs.edit/update`), o'chirish; yangi servis — qadamli forma (mashina qidirish/tez mijoz+mashina → mahsulotlar va qo'lda qatorlar → ish haqi, chegirma, to'lov turlari, nasiya, konsignatsiya → tasdiq), `service-logs.create` props va `ServicePos` maydonlari bilan bir xil payload. Commit.

### Task 8: Mahsulotlar bo'limi

Ro'yxat/qidiruv/filtr, ko'rish, yaratish/tahrirlash (`ProductForm` maydonlari), qoldiq tuzatish, katalogdan nusxa, ommaviy qo'shish, inventarizatsiya (ro'yxat/yaratish/ko'rish/yakunlash), kategoriyalar. Commit.

### Task 9: Ta'minotchilar bo'limi

Ro'yxat + balanslar, ko'rish, yaratish/tahrirlash/o'chirish, to'lov kiritish. Commit.

### Task 10: Hisobot bo'limi

`reports.index` (sana oralig'i filtri, asosiy ko'rsatkichlar, ro'yxatlar), `reports.reminders`, `reports.branches` (ruxsat bo'lsa). Commit.

### Task 11: Ko'proq bo'limi

Menyu (ruxsatga qarab) + ekranlar: mijozlar, mashinalar, to'lovlar/nasiya, xarajatlar, oylik maoshlar, xodimlar, filiallar, avto markalar (ko'rish/qo'shish/tahrirlash/o'chirish); sozlamalar: profil (`profile.update`), til (`PATCH /locale`), chiqish. Commit.

### Task 12: Bot menyu tugmasi + yakuniy tekshiruv

- Create: `app/Console/Commands/SetUsersBotMenuButton.php` (`telegram:users-menu-button` → `setChatMenuButton` web_app `url('/staff')`); test Http::fake bilan.
- To'liq test to'plami, `npm run build`, Playwright bilan `/staff` ni Telegram stub (`window.Telegram.WebApp`) bilan ochib asosiy oqimlarni tekshirish. Commit.
