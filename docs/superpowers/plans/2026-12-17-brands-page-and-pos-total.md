# Brendlar page + editable POS total — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Company "Brendlar" page with bulk price/stock entry, and an editable products total in the mini app POS.

**Architecture:** New `ProductBrandController` (index/show/update) + `Pages/ProductBrands/{Index,Show}.tsx`; brand resolved through `products.global_product_id → global_products.brand_id`. POS change is frontend-only in `StaffApp/screens/service/Pos.tsx` with a pure helper.

**Tech Stack:** Laravel 12, Inertia + React/TSX, Tailwind, PHPUnit feature tests.

**Spec:** `docs/superpowers/specs/2026-12-17-brands-page-and-pos-total-design.md`

## Global Constraints

- UI copy in Uzbek (Latin). Don't run prettier --write.
- Route names `product-brands.*` (admin `brands.*` already exists). Middleware `can:products.manage`, inside the existing auth/workshop group — check `EnsureActiveWorkshop`/`EnsureOnboardingComplete` allowlists are not needed (company route, active workshop required anyway).
- XATO brand never listed (`Brand` name `GlobalProduct::XATO_BRAND`).
- Stock edit = `StockMovementService::recordAdjustment` only; no expense, no supplier ledger.
- Prices saved in UZS: `currency='UZS'`, `purchase_price_uzs`=`purchase_price`, `selling_price_uzs`=`selling_price`.
- No pagination on the brand page.
- After build: `npm run build` (repo dir is production).

## Review Focus

- Product of another workshop / other branch / other brand sent in update → 403/ignored, untouched (test in Task 1).
- Row where only price changed → no StockMovement created (test in Task 1).
- Stock adjustment's average-cost recompute must not overwrite the typed purchase price (test in Task 1).
- POS total typed when all lines are 0-priced → split by quantity (test in Task 3).
- POS rounding: rescaled `qty*unitPrice` sum equals typed total exactly (test in Task 3).

---

### Task 1: Backend — ProductBrandController

**Files:**
- Create: `app/Http/Controllers/ProductBrandController.php`
- Modify: `routes/web.php` (inside the group that holds `products.*`, `can:products.manage`)
- Test: `tests/Feature/ProductBrandPageTest.php` (use `CreatesTestWorkshop`, `RefreshDatabase`)

**Interfaces:**
- Produces routes: `GET /product-brands` → `product-brands.index`; `GET /product-brands/{brand}` → `product-brands.show`; `PUT /product-brands/{brand}` → `product-brands.update`.
- Index props: `brands: {id, name, products_count}[]` (sorted by name).
- Show props: `brand: {id, name}`, `products: {id, name, unit, sku, purchase_price, selling_price, stock_quantity, category: string|null}[]` (sorted by category name, then name).
- Update payload: `items: {id:int, purchase_price:numeric>=0, selling_price:numeric>=0, stock_quantity:numeric>=0}[]` (min 1). Redirect back with flash `success` "N ta mahsulot yangilandi".

- [ ] **Step 1: Write failing tests**
  - `test_index_lists_only_brands_with_workshop_products_and_hides_xato`: brands A (2 products in workshop), B (only in another workshop), XATO (1 product) → props `brands` = [A with products_count 2].
  - `test_show_lists_all_brand_products_without_pagination`: 40 products of brand A → `products` count 40.
  - `test_branch_manager_sees_only_own_branch_products`.
  - `test_update_sets_prices_and_stock_as_adjustment`: product stock 0 → items stock 5, prices 50000/70000 → product purchase_price_uzs 50000, selling_price 70000, currency UZS, stock 5; one `stock_movements` row `movement_type='adjustment'`; `expenses` count 0.
  - `test_update_price_only_creates_no_movement`.
  - `test_update_keeps_typed_purchase_price_after_adjustment`: product with an existing 'in' lot at cost 40000 → update purchase 50000 & stock 10 → purchase_price stays 50000.
  - `test_update_rejects_foreign_products`: product id from another workshop or another brand → 403, nothing changed.
- [ ] **Step 2: Run** `php artisan test --filter=ProductBrandPageTest` → FAIL (route not defined).
- [ ] **Step 3: Implement controller.** Brand query: `Brand::whereNot('name', GlobalProduct::XATO_BRAND)->whereHas(...)` via join `products.global_product_id = global_products.id` scoped to `workshop_id` (+ branch for `!canAccessAllBranches()`), `withCount` the same. Update: inside `DB::transaction`, load products with `whereIn(id)` + workshop + brand + branch scope; if count ≠ items count → `abort(403)`. Per row: set prices (UZS fields) and save; if stock differs → `recordAdjustment($id, $qty, 'Brend sahifasidan tuzatish')`, then re-save typed purchase price fields.
- [ ] **Step 4: Run** the filter → PASS.
- [ ] **Step 5: Commit** `feat(products): brand page backend with bulk price/stock update`.

### Task 2: Frontend — Brendlar pages + sidebar

**Files:**
- Create: `resources/js/Pages/ProductBrands/Index.tsx`, `resources/js/Pages/ProductBrands/Show.tsx`
- Modify: `resources/js/Layouts/AppLayout.tsx:77` (new item before categories: label "Brendlar", route `product-brands.index`, active `product-brands.*`, icon `Tag`, permission `products.manage`)

**Interfaces:** Consumes Task 1 props/routes.

- [ ] **Step 1: Index** — compact list/grid of brand cards (name + "N ta mahsulot"), click → show. Follow `Pages/Categories/Index.tsx` layout/components.
- [ ] **Step 2: Show** — header with brand name + "Narx qo'yish" button (toggles edit mode; in edit mode buttons "Saqlash"/"Bekor qilish"). Dense table: `py-1.5 text-sm` rows, columns Nomi (+category small), Birlik, Tan narx, Sotuv narx, Qoldiq. Edit mode: three numeric inputs per row (`h-8`, right-aligned); `useForm`/`router.put` sending only rows whose values changed; disable Saqlash when nothing changed.
- [ ] **Step 3: Verify** `npx tsc --noEmit` clean for these files, `npm run build` succeeds; full `php artisan test` passes.
- [ ] **Step 4: Commit** `feat(products): Brendlar page with inline price/stock editing`.

### Task 3: Mini app POS — editable products total

**Files:**
- Create: `resources/js/StaffApp/lib/rescale.ts`
- Modify: `resources/js/StaffApp/screens/service/Pos.tsx` (lines state ~:139, "Tanlanganlar" section ~:470)
- Test: `resources/js/StaffApp/lib/rescale.test.ts` only if a JS test runner exists in package.json; otherwise a node one-off script in the scratchpad asserting the cases below.

**Interfaces:**
- `rescaleTotal(lines: {quantity:number; unitPrice:number}[], total:number): number[]` → new unit prices (same order).

- [ ] **Step 1: Cases** — `[{q:4,p:70000},{q:1,p:30000}]`, total 300000 → sum(q·p) === 300000; all p=0, q=[4,1], total 50000 → line sums 40000/10000; total 0 → all 0; empty → [].
- [ ] **Step 2: Implement** — weights = line sums (fallback: quantities); unit = round(total·w/Σw / q, 2); put the remaining difference on the largest-weight line's unit price (remainder / its qty, round 2); if that can't be exact due to qty, accept ≤1 so'm drift only on that line. Verify cases.
- [ ] **Step 3: Wire into Pos.tsx** — each line keeps `basePrice` (original selling/manual price); under the lines show "Mahsulotlar jami" `Input inputMode="decimal"` bound to a local string; on change apply `rescaleTotal` to `unitPrice`. Qty change / add / remove → reset every `unitPrice` to `basePrice` and clear the typed total. Each line shows `formatMoney(quantity*unitPrice)` in `text-xs text-slate-500`.
- [ ] **Step 4: Verify** tsc clean, `npm run build`, `php artisan test --filter=Staff` passes.
- [ ] **Step 5: Commit** `feat(staff-app): editable products total in POS rescales line prices`.
