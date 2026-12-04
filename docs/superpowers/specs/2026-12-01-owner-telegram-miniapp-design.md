# Xodimlar uchun Telegram Mini App (ega/menejer ilovasi) — dizayn

**Sana:** 2026-12-01
**Holat:** Tasdiqlangan (2026-12-01)

## Maqsad va sabab

Ustaxona egasi va menejerlari tizimdagi **hamma ishni** saytga kirmasdan,
Telegram ichida, telefon uchun maxsus yozilgan sodda ilova orqali bajara
olsin. Maqsad — foydalanishni osonlashtirish. Saytni telefonga moslashtirish
emas, balki alohida, to'laqonli mini app: saytni moslashtirib qilingan dizayn
yaxshi chiqmaydi.

Mijozlar (avtomobil egalari) uchun mavjud "Mening garajim" mini app'i
(`/miniapp`, `resources/js/MiniApp/`) **o'zgarmaydi** va alohida qoladi.

## Maqsadlar

- Telegram ichida ochiladigan alohida React SPA (Inertia'siz).
- Pastda qotib turuvchi 5 ta tugma:
  `Mahsulotlar · Ta'minotchilar · [ Xizmat ] · Hisobot · Ko'proq`.
  O'rtadagi **Xizmat** — asosiy, kattaroq, ilova shu bo'limda ochiladi.
  **Ko'proq** — sozlamalar va qolgan barcha sahifalarga o'tish ro'yxati.
- Saytdagi imkoniyatlarning **to'liq** to'plami (foydalanuvchi tanlagan
  "B variant"): har bir bo'limda ko'rish, yaratish, tahrirlash, o'chirish —
  saytda nima bo'lsa.
- Director **va** menejerlar foydalanadi; har kim saytdagi Spatie
  ruxsatlari doirasida ishlaydi (ruxsati yo'q tugma/amal ko'rinmaydi, API
  esa baribir 403 qaytaradi).
- Ilova ichida ro'yxatdan o'tish va login/parol bilan kirish.
- Minimalizm va soddalik — majburiy talab.

## Maqsad emas (non-goals)

- Superadmin funksiyalari (workshops, global katalog, global kategoriyalar,
  obuna to'lovlari, workshop'ga "nomidan kirish") — faqat saytda qoladi.
- Excel/PDF eksportlar — birinchi versiyada yo'q *(mening qarorim)*.
- Mijozlar mini app'i va mijozlar boti — tegilmaydi.
- Saytning mavjud Inertia sahifalarini o'zgartirish yoki telefonga
  moslashtirish.

## Anti-maqsadlar (texnik ishlasa ham muvaffaqiyatsizlik hisoblanadi)

- Sayt formalari "siqib" ko'chirilgan, murakkab, chalkash ekranlar.
- Biznes mantiq (servis yozish, ombor harakati, to'lov, qarz hisobi) ikki
  joyda alohida yozilib, sayt va ilova turli natija beradigan holat.
- Bir Telegram akkaunt orqali boshqa birovning ustaxonasiga kirish
  imkoniyati.

## Ko'rib chiqilgan yondashuvlar

1. **Mavjud Inertia sahifalarini Telegram rejimida ochish** (pastki panel,
   sidebar yashirilgan). Eng tez, kod bitta. *Rad etildi:* foydalanuvchi
   fikricha moslashtirilgan sayt dizayni yaxshi chiqmaydi.
2. **Alohida React SPA va xodimlar uchun JSON API** — **TANLANDI.**
   Telefon uchun toza, to'laqonli ilova. Narxi: ko'p ish; dublikatlanish
   xavfi biznes mantiqni umumiy servislarga chiqarish orqali kamaytiriladi
   (pastga qarang).
3. **Aralash** (Inertia asos, faqat "Xizmat" yangidan). *Rad etildi* —
   1-yondashuvdagi sababga ko'ra.

## Qabul qilingan qarorlar

### Kirish va autentifikatsiya (foydalanuvchi tasdiqlagan)

- Ilova **users bot** (`@oilcontrol_customers_bot`,
  `TELEGRAM_USERS_BOT_TOKEN`) menyu tugmasidan ochiladi. Mijozlar boti
  alohida.
- Har bir API so'rovi `X-Telegram-Init-Data` sarlavhasini yuboradi va u
  users bot tokeni bilan HMAC orqali tekshiriladi (mavjud
  `VerifyTelegramInitData` mantig'i qayta ishlatiladi, lekin tokeni boshqa —
  middleware'ni bot tokenini parametr sifatida oladigan qilib umumlashtirish
  kerak).
- Oqim:
  - Telegram `user.id` qaysidir `users.telegram_chat_id` ga teng bo'lsa,
    o'sha user sifatida **avtomatik kiradi** (saytda Telegram'ni allaqachon
    tasdiqlagan egalar ham darhol kiradi).
  - Bog'lanmagan bo'lsa, ikki tugmali ekran ko'rsatiladi:
    - **Kirish:** telefon va parol (saytdagi `LoginRequest` qoidalari
      bilan, throttle ham). Muvaffaqiyatli kirishda shu Telegram akkaunt
      userga bog'lanadi (`telegram_chat_id`, `telegram_verified_at = now`).
    - **Ro'yxatdan o'tish:** ism, telefon, parol. Saytdagi
      `RegisteredUserController::store` bilan bir xil natija: `director`
      roli, yangi Workshop, 30 kunlik bepul sinov va
      `onboarding_step = products`. Telegram kod tasdiqlash **o'tkazib
      yuboriladi**: akkaunt darhol bog'lanadi va tasdiqlangan hisoblanadi.
  - **Chiqish** tugmasi (Ko'proq → Sozlamalar) faqat ilovadan chiqaradi,
    Telegram bog'lanishi saqlanadi. Shu sababli xabarnomalar to'xtamaydi
    (foydalanuvchi tasdiqlagan). Bu uchun `users` jadvaliga yangi
    `telegram_app_active` (boolean) ustuni qo'shiladi: avtomatik kirish faqat
    `telegram_chat_id` mos kelsa **va** shu ustun `true` bo'lsa ishlaydi.
    Login/ro'yxatdan o'tish uni `true` qiladi, "Chiqish" esa `false`.
    Saytda Telegram'ni allaqachon tasdiqlagan mavjud userlar uchun
    migratsiyada `true` qilib qo'yiladi.
- Bitta Telegram akkaunt faqat bitta userga bog'lanadi. Boshqa userga
  bog'langan Telegram akkaunt bilan boshqa userga login qilinsa, eski
  bog'lanish uziladi.
- **Akkaunt boshqa Telegram'ga bog'langan bo'lsa (foydalanuvchi tasdiqlagan,
  A variant):** login muvaffaqiyatli bo'lsa, yangi Telegram eskisining
  o'rniga o'tadi. Eski chatga users bot orqali "Akkauntingizga boshqa
  Telegram'dan kirildi" degan xabar yuboriladi. Shundan keyin xabarnomalar
  yangi Telegram'ga keladi.
- Sessiya yoki token saqlanmaydi: ishonch manbai har so'rovdagi imzolangan
  `initData`.
- Shaxsiy chatda Telegram `user.id` `chat_id` ga teng, shuning uchun
  alohida ustun kerak emas *(mening qarorim)*.
- ~~`superadmin` roli ilovaga kirsa, "Bu funksiyalar faqat saytda" ekrani
  ko'rsatiladi~~ — **2026-12-04 o'zgardi (foydalanuvchi qarori):** superadmin
  kiradi, ustaxona tanlaydi (saytdagi `/workshops/switch` route'lari orqali) va
  o'sha ustaxona nomidan ishlaydi; tepada "Admin rejimi" banneri. Superadmin
  ustaxonaning o'quv sikliga majburlanmaydi. Global katalog va boshqa admin
  bo'limlari baribir faqat saytda.
- Muhim: `users.telegram_chat_id` hisobot va obuna ogohlantirishlari
  yuboriladigan kanal ham hisoblanadi. Shu sababli bog'lash xabarnomalar
  qayerga borishiga ham ta'sir qiladi (yuqoridagi A variantga qarang).

### O'quv sikli (foydalanuvchi tasdiqlagan)

Ilovadan ro'yxatdan o'tgan (yoki sikli hali tugamagan) ustaxonaga ilovada
ham o'quv sikli taklif qilinadi: mahsulotlar → mashina → birinchi sotuv →
natija. Har qadamda **"O'tkazib yuborish"** tugmasi bor. Holat saytdagi
`workshops.onboarding_step` bilan umumiy, ya'ni saytda boshlangan sikl
ilovada davom etadi va aksincha. Sikl ostidagi mantiq (`OnboardingController`,
`OnboardingCleanupService`) API orqali qayta ishlatiladi.

### Bo'limlar tarkibi

| Tugma | Tarkibi (saytdagi ekvivalent) |
|---|---|
| **Xizmat** (markaz) | Yangi servis yozish (`ServicePos` mantiqi: mashina qidirish/qo'shish, mahsulotlar, qo'lda qo'shilgan qatorlar, ish haqi, to'lov turlari, chegirma, nasiya, konsignatsiya), servislar ro'yxati, ko'rish, tahrirlash va o'chirish |
| **Mahsulotlar** | Ro'yxat/qidiruv, yaratish/tahrirlash, qoldiq tuzatish, katalogdan nusxa olish, ommaviy qo'shish, inventarizatsiya, kategoriyalar |
| **Ta'minotchilar** | Ro'yxat, balans/qarz, yaratish/tahrirlash, to'lov kiritish |
| **Hisobot** | `reports.index` ko'rsatkichlari, eslatma samaradorligi, filiallar taqqoslash (ruxsat bo'lsa) |
| **Ko'proq** | Mijozlar, mashinalar, to'lovlar va nasiya, xarajatlar, oylik maoshlar, xodimlar, filiallar, avto markalar; sozlamalar: profil, til, chiqish |

Ruxsatga qarab: menejerda biror bo'lim butunlay yo'q bo'lsa, tugma
ko'rinadi, lekin "ruxsat yo'q" holatini ko'rsatadi *(mening qarorim:
pastki panel hamma uchun bir xil turadi, joylar sakramaydi)*.

### Bosqichlar (har biri alohida ishlatib ko'riladi)

1. **Asos:** shell (pastki 5 tugma, Telegram BackButton, mavzu), kirish,
   ro'yxatdan o'tish, o'quv sikli, **Xizmat** bo'limi to'liq.
2. **Mahsulotlar** va **Ta'minotchilar**.
3. **Hisobot** va **Ko'proq** ichidagi barcha sahifalar.

### Texnik arxitektura

- **Frontend:** `resources/js/StaffApp/` (yangi papka), entry
  `resources/js/staffapp.tsx`, Blade `resources/views/staffapp.blade.php`,
  route `GET /staff`. Vite `input` ga qo'shiladi. React 19, Tailwind 4,
  lucide-react, axios (mavjud stack). Ilova ichida navigatsiya uchun oddiy
  holat yoki kichik router (ixtiyoriy).
- **Backend — "Inertia ko'prigi" (amalga oshirish paytida qabul qilingan
  qaror, alohida JSON API o'rniga):** mavjud web route va kontrollerlar
  o'zgarishsiz qayta ishlatiladi. Ilova har so'rovga `X-Staff-App: 1`
  sarlavhasini qo'shadi. `StaffAppBridge` middleware (web guruhida,
  `HandleInertiaRequests` dan oldin) bunday so'rovga `X-Inertia`,
  `X-Inertia-Version` va `Accept: application/json` qo'yadi. Natijada
  GET so'rovlari sahifa props'ini JSON ko'rinishida qaytaradi, validatsiya
  xatolari 422 JSON bo'ladi, har qanday redirect esa
  `{redirect, flash, errors}` JSON'iga aylantiriladi. Shu tarzda biznes
  mantiq, Spatie ruxsatlari, workshop/filial doirasi, obuna
  (`CheckSubscription`), `EnsureActiveWorkshop` va o'quv sikli
  (`EnsureOnboardingComplete`) sayt bilan **bitta joyda** qoladi va hech
  narsa takrorlanmaydi.
- **Autentifikatsiya:** oddiy Laravel web sessiyasi (cookie va CSRF).
  `/staff/auth/*` endpointlari users bot tokeni bilan `initData` ni
  tekshiradi va `Auth::login` qiladi. Ilova har ochilganda
  `/staff/auth/telegram` chaqiriladi va sessiya Telegram akkauntga mosligi
  qayta tekshiriladi. Sessiya muddati tugasa (401/419), ilova shu orqali
  avtomatik qayta kiradi.
- **Ro'yxatdan o'tish mantig'i** `App\Actions\RegisterWorkshopOwner` ga
  chiqariladi va uni sayt ham, ilova ham chaqiradi.

### Dizayn tili *(mening qarorim)*

- Telegram `themeParams` ranglari (fon, matn, tugma) va qorong'i/yorug'
  rejimni kuzatadi. Aksent: OilControl amber (mijozlar mini app'idagidek).
- Bir ekranda bitta asosiy amal. Asosiy saqlash tugmasi uchun Telegram
  `MainButton`, orqaga qaytish uchun `BackButton` ishlatiladi.
- Ro'yxatlar karta/qator ko'rinishida, jadvallar yo'q. Formalar bir
  ustunli; uzun formalar qadamlarga bo'linadi (ayniqsa yangi servis:
  mashina → mahsulotlar → to'lov → tasdiq).
- Pastki panel `safe-area-inset-bottom` ni hisobga oladi.
- Til: foydalanuvchining sayt tilidagi (`uz`/`ru`) mavjud `lang/`
  tarjimalari qayta ishlatiladi.

## Quruvchiga qoldirilgan

- Ilova ichidagi router tanlovi va state boshqaruvi.
- Servis/action sinflarga ajratishning aniq chegaralari.
- Har bir ekranning aniq joylashuvi (yuqoridagi dizayn tili doirasida).
- Testlar: har bir API endpoint uchun feature test (ruxsat, workshop
  doirasi, initData), web va API bir xil natija berishini tekshiruvchi
  testlar (umumiy servislar orqali).
