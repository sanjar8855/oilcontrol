# Mijoz cashback'i va mini app kassasini soddalashtirish — dizayn

Sana: 2026-12-17

## Maqsad

Mijozni qaytib kelishga undash: har bir to'langan savdodan mijozga cashback yig'iladi,
mijoz uni Telegram'da kuzatadi va xohlagan servisda to'lovdan ayirtiradi (hatto savdoni to'liq yopishi mumkin).

## Qarorlar (foydalanuvchi bilan kelishilgan)

- Foiz — kompaniya sozlamasida, boshlang'ich qiymat **10%**.
- Cashback faqat **haqiqatan pul bilan to'langan** summadan (naqd/karta/…), chegirmadan keyin.
  Cashbackdan to'langan qismdan cashback berilmaydi. Nasiya qismi uchun cashback qarz to'langanda beriladi.
- Kassada cashback ishlatish ixtiyoriy: "tegmasdan" qoldirilsa balans yig'ilishda davom etadi.

## Ma'lumotlar

- `workshops.cashback_percent` decimal(5,2) default 10.
- `clients.cashback_balance` decimal(12,2) default 0 — ledger yig'indisining keshi.
- `client_cashback_transactions`: workshop_id, client_id, service_log_id (cascade), payment_id (null on delete),
  type `earn|spend`, amount (ishorali: earn +, spend −), notes, timestamps.
- `payments.payment_method` ENUM'iga `cashback` qo'shiladi.
- Yangi permission `workshop-settings.manage` (director + superadmin), migratsiya orqali beriladi.

## Mantiq — `App\Services\CashbackService`

- `ServiceLog::addPayment()` dan keyin chaqiriladi:
  - method ≠ cashback → `earn` = round(amount × percent / 100) (> 0 bo'lsa).
  - method = cashback → `spend` = −amount (balansdan oshmasligi tekshiriladi controllerda).
- To'lov o'chirilsa → shu to'lovga bog'langan yozuvlar qaytariladi (balans tuzatiladi, yozuv o'chadi).
- Servis o'chirilsa → shu servisdagi barcha yozuvlar qaytariladi.

## Kassa (staff mini app, `Pos.tsx`, 3-qadam)

- "Ish haqi" olib tashlanadi.
- "Chegirma" — Toggle; yoqilganda summa maydoni chiqadi, o'chirilganda 0 yuboriladi.
- To'lov usullari: faqat Naqd va Karta (Click/Payme olib tashlanadi — faqat mini app'da).
- Mijozning cashback balansi ko'rinadi; "Cashbackdan to'lash" toggle → summa + "Hammasi" (min(balans, jami)).
- Nasiya va Izoh qoladi.
- Backend `service-logs.store` yangi `cashback_amount` maydonini qabul qiladi (balans va jamidan oshmasin).

## Sozlamalar

- Yangi "Kompaniya sozlamalari" sahifasi (sayt `/workshop-settings` + mini app "Ko'proq" menyusi): cashback foizi 0–100.

## Telegram (`oilcontrol_bot`)

- Kvitansiyaga: "+X so'm cashback · Jami cashback: Y so'm".
- Qarz to'langanda cashback qo'shilsa ham xabar yuboriladi.
- Mijoz mini app'i (`/miniapp`, `GarageController::index`) har bir kompaniya bo'yicha `cashback_balance` va oxirgi yozuvlarni qaytaradi.

## Doiradan tashqari

- Ko'p mijozga aksiya xabarlari, tashriflar soni bo'yicha takliflar — keyingi bosqich.
- Saytdagi (desktop) ServicePos'da cashbackdan to'lash — hozircha yo'q (cashback yig'ilishi u yerda ham ishlaydi).

## Update 2026-12-17: discount instead of cashback

The mini app POS "Chegirma" toggle no longer takes a typed amount. When on, the
company's cashback percent is subtracted immediately (400 000 → 360 000 at 10%)
and the sale is saved with `service_logs.earns_cashback = false`, so neither the
sale nor later debt repayments on it accrue cashback. Off (default) = normal
cashback accrual. Sales from the desktop site always have `earns_cashback = true`.
