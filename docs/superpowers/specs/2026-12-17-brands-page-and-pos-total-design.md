# Company "Brendlar" page + editable POS total (mini app) — design

Date: 2026-12-17 · Status: approved by user

## 1. Brendlar page (web, company side)

**Why:** companies (e.g. workshop 2: 186 products, all stock 0, 69 unpriced) need a fast way
to enter cost/selling price and stock brand by brand.

- Sidebar "Ombor": new **Brendlar** item above "Kategoriyalar" (permission `products.manage`).
- `GET /product-brands` (`product-brands.index`): brands that have ≥1 product in the current
  workshop (brand resolved via `products.global_product_id → global_products.brand_id`),
  with product counts. XATO excluded. Products without a global link / brand are not shown.
- `GET /product-brands/{brand}` (`product-brands.show`): all of the workshop's products of that
  brand, no pagination, compact dense table: name, unit, tan narx, sotuv narx, qoldiq.
  Managers without all-branch access see only their branch's products (same rule as
  `CategoryController::show`).
- "Narx qo'yish" button toggles edit mode: inputs for purchase price, selling price, stock per row;
  one "Saqlash" sends only changed rows to `PUT /product-brands/{brand}` (`product-brands.update`).
- Prices entered in so'm (UZS). Stock is set to the entered value as an **adjustment**
  (StockMovementService adjustment record), **no expense / supplier debt** (user chose option A).
- Server checks every product belongs to the workshop, the brand, and the user's branch scope.

**Approaches:** dedicated page (chosen) vs. a brand filter on the Products index (rejected: index is
paginated and not built for bulk inline editing).

## 2. Editable products total in mini app POS (`StaffApp/screens/service/Pos.tsx`)

**Why:** the customer cares about the total, not the per-litre price; staff should be able to type
the agreed total and sell.

- Under "Tanlanganlar": a "Mahsulotlar jami" input showing the products subtotal; each line shows
  its line sum in small text.
- Typing a new total rescales unit prices **proportionally** to each line's share so the sum equals
  the typed total exactly (rounding remainder goes to the largest line). Works up and down.
- If all lines are priced 0, the total is split by quantity share.
- Changing quantity or adding/removing lines resets unit prices to the product's normal selling
  price (manual lines keep their entered price); the total can be typed again.
- Payload unchanged (`unit_price` per line) — no backend change.

**Approaches:** proportional rescale (chosen) vs. turning the difference into `discount_amount`
(rejected: can only lower the total, hides real sale prices).
