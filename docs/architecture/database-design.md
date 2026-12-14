# Juhar — Database Design (Pilot P0)

**Version:** 1.0  
**Date:** 13 November 2026  
**Database:** PostgreSQL 16  
**ORM:** Prisma  

---

## 1. Design Principles

| Principle | Implementation |
|---|---|
| Money in integer paise | All amounts stored as `INT` (1 INR = 100 paise). No floats. |
| UTC timestamps | All `timestamp` columns use `timestamptz`. App converts for display. |
| UUID primary keys | `UUID v4` — non-sequential, safe for public URLs and APIs. |
| Human-readable order numbers | `JUH-YYYYMMDD-XXXX` format. Separate from UUID PK. |
| Immutable order history | Order items snapshot product title, SKU, and price at time of purchase. Address is snapshot as JSONB. Source data may change later. |
| Soft deletes for catalog | Products and categories use `publish_status` / `active` flags. Never hard-delete — preserves order history references. |
| Audit everything | All admin/system mutations logged in `audit_events` with actor, action, before/after state. |
| Row-level locking for inventory | `SELECT ... FOR UPDATE` on inventory rows during checkout to prevent overselling. |

---

## 2. Entity Summary

| # | Entity | Purpose | Estimated Pilot Rows |
|---|---|---|---|
| 1 | users | Customer accounts (phone-based) | ~100–500 |
| 2 | addresses | Delivery addresses per user | ~200–1000 |
| 3 | categories | Product categories (Everyday, Signature, Heritage, Celebrations) | ~5–10 |
| 4 | products | Saree/textile listings | ~20–30 |
| 5 | product_variants | Purchasable SKUs (color/size/weave variations) | ~40–80 |
| 6 | product_media | Product images and optional video | ~100–200 |
| 7 | inventory | Stock levels per variant | ~40–80 |
| 8 | inventory_reservations | Temporary stock holds during checkout | ~10–50 active |
| 9 | cart_items | Customer shopping cart | ~50–200 |
| 10 | orders | Customer orders | ~50–200 |
| 11 | order_items | Line items per order | ~50–300 |
| 12 | payments | Payment attempts and confirmations | ~50–200 |
| 13 | shipments | Shipping/tracking info per order | ~50–200 |
| 14 | returns | Return requests | ~5–20 |
| 15 | refunds | Refund records tied to returns | ~5–20 |
| 16 | admin_users | Admin/staff accounts with roles | ~3–5 |
| 17 | audit_events | All admin and system mutations | Growing |
| 18 | webhook_events | Inbound webhook payloads (payments, shipping) | Growing |
| 19 | wishlist_items | Colours a customer saved (the heart) | ~100–1000 |
| 20 | reviews | One rating (and optional words) per customer per saree | ~50–500 |

---

## 3. Detailed Table Definitions

### 3.1 users

Customer accounts identified by phone number.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | |
| phone | VARCHAR(15) | UNIQUE, NOT NULL | E.164 format (+91XXXXXXXXXX) |
| name | VARCHAR(100) | NULL | Set after first order or profile update |
| email | VARCHAR(255) | NULL, UNIQUE | Optional, for receipts |
| verified_at | TIMESTAMPTZ | NULL | Set when OTP verified |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | active, suspended |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `phone` (unique), `status`

---

### 3.2 addresses

Delivery addresses. Each user can have multiple; one marked default.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| user_id | UUID | FK → users.id, NOT NULL | ON DELETE CASCADE |
| label | VARCHAR(50) | NULL | "Home", "Office", etc. |
| recipient_name | VARCHAR(100) | NOT NULL | May differ from user name |
| recipient_phone | VARCHAR(15) | NOT NULL | Delivery contact |
| line1 | VARCHAR(255) | NOT NULL | Street / house / flat |
| line2 | VARCHAR(255) | NULL | Area / locality |
| landmark | VARCHAR(255) | NULL | Near / behind |
| city | VARCHAR(100) | NOT NULL | |
| district | VARCHAR(100) | NOT NULL | Important for Odisha delivery |
| state | VARCHAR(100) | NOT NULL, DEFAULT 'Odisha' | |
| pin_code | VARCHAR(6) | NOT NULL | Indian PIN code |
| is_default | BOOLEAN | NOT NULL, DEFAULT false | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `user_id`, `pin_code`  
**Constraint:** Application-level — only one `is_default = true` per user

---

### 3.3 categories

Product categories for catalog organization.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| slug | VARCHAR(100) | UNIQUE, NOT NULL | URL-safe: "everyday", "heritage" |
| name | VARCHAR(100) | NOT NULL | Display name |
| description | TEXT | NULL | |
| image_url | VARCHAR(500) | NULL | Category banner image |
| sort_order | INT | NOT NULL, DEFAULT 0 | Display ordering |
| active | BOOLEAN | NOT NULL, DEFAULT true | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `slug` (unique), `active + sort_order`

---

### 3.4 products

Main product listing. One product can have multiple variants and media.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| slug | VARCHAR(200) | UNIQUE, NOT NULL | URL-safe, auto-generated from title |
| title | VARCHAR(255) | NOT NULL | "Sambalpuri Ikat Silk Saree – Maroon & Gold" |
| description | TEXT | NULL | Rich product description |
| short_description | VARCHAR(500) | NULL | For product cards |
| category_id | UUID | FK → categories.id, NOT NULL | |
| publish_status | VARCHAR(20) | NOT NULL, DEFAULT 'draft' | draft, published, archived |
| fabric | VARCHAR(100) | NULL | "Pure Silk", "Cotton", "Silk-Cotton Blend" |
| weave_method | VARCHAR(100) | NULL | "Handloom Ikat", "Powerloom" — honest labeling |
| origin | VARCHAR(200) | NULL | "Sonepur, Subarnapur District, Odisha" |
| care_instructions | TEXT | NULL | Wash care details |
| blouse_piece | VARCHAR(100) | NULL | "Included – 0.8m unstitched" or "Not included" |
| length | VARCHAR(50) | NULL | "5.5 meters" / "6.3 meters with blouse" |
| width | VARCHAR(50) | NULL | "46 inches" |
| weight | VARCHAR(50) | NULL | "450 grams" |
| occasion | VARCHAR(100)[] | NULL | Array: ["Daily Wear", "Festive", "Wedding"] |
| tags | VARCHAR(100)[] | NULL | Searchable tags |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `slug` (unique), `category_id`, `publish_status`, `fabric`, `weave_method`  
**Full-text search:** `title`, `description`, `tags` (for pilot, `ILIKE` is sufficient; no need for tsvector)

---

### 3.5 product_variants

Purchasable SKU. Each product has at least one variant.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| product_id | UUID | FK → products.id, NOT NULL | ON DELETE CASCADE |
| sku | VARCHAR(50) | UNIQUE, NOT NULL | "JUH-IKT-MRN-001" |
| name | VARCHAR(100) | NULL | Variant label: "Maroon with Gold Border" |
| color | VARCHAR(50) | NULL | Primary color for filtering |
| attributes | JSONB | NULL | Flexible: {"border": "gold zari", "pallu": "contrast"} |
| price_paise | INT | NOT NULL | Price in paise (e.g., 350000 = ₹3,500) |
| compare_at_paise | INT | NULL | Original/MRP for showing discount; NULL = no discount |
| active | BOOLEAN | NOT NULL, DEFAULT true | |
| sort_order | INT | NOT NULL, DEFAULT 0 | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `sku` (unique), `product_id`, `active`, `price_paise`, `color`  
**Constraint:** `price_paise > 0`, `compare_at_paise IS NULL OR compare_at_paise > price_paise`

---

### 3.6 product_media

Images and optional video for products/variants.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| product_id | UUID | FK → products.id, NOT NULL | ON DELETE CASCADE |
| variant_id | UUID | FK → product_variants.id, NULL | NULL = applies to all variants |
| object_key | VARCHAR(500) | NOT NULL | Storage key of the large copy: "products/{product_id}/{uuid}.webp" |
| thumbnail_key | VARCHAR(500) | NULL | Storage key of the small copy: "products/{product_id}/{uuid}-thumb.webp" |
| type | VARCHAR(20) | NOT NULL | "image", "video" |
| mime_type | VARCHAR(50) | NOT NULL | "image/jpeg", "image/webp", "video/mp4" |
| alt_text | VARCHAR(255) | NULL | Accessibility description |
| width | INT | NULL | Pixel width |
| height | INT | NULL | Pixel height |
| size_bytes | INT | NULL | File size |
| sort_order | INT | NOT NULL, DEFAULT 0 | First image = primary |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `product_id + sort_order`, `variant_id`

> **How it is used today (item 51, no schema change):** only `type = 'image'` rows exist (no video yet). `object_key` is the large copy and `thumbnail_key` the small one, both WebP under `products/{product_id}/{uuid}.webp` and `...-thumb.webp` (the columns hold keys, never addresses: the API builds the public address from the key and the storage setting, so moving from a local folder to Cloudflare R2 changes the setting and the files, not the rows). `mime_type` is always `image/webp`; `width`/`height` are those of the large copy; `sort_order` runs 0, 1, 2... with no gaps (the first photo is the cover) and is kept gap-free by the API under a row lock on the product; at most 10 photos per product (enforced by the API, not by a database rule). Deleting a product deletes its rows (CASCADE) but not the files. Changes are audited as `product.photo_added`, `product.photo_updated`, `product.photos_reordered` and `product.photo_removed` (entity = the product).

---

### 3.7 inventory

One row per variant. Source of truth for stock levels.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| variant_id | UUID | PK, FK → product_variants.id | One-to-one |
| on_hand | INT | NOT NULL, DEFAULT 0 | Physical stock count |
| reserved | INT | NOT NULL, DEFAULT 0 | Held for pending orders |
| unavailable | INT | NOT NULL, DEFAULT 0 | Damaged / QC hold |
| version | INT | NOT NULL, DEFAULT 1 | Optimistic locking |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Computed (app-level):** `available = on_hand - reserved - unavailable`  
**Constraints:** `on_hand >= 0`, `reserved >= 0`, `unavailable >= 0`, `reserved + unavailable <= on_hand`

> **Implementation status (2026-11-22):** The `CHECK` constraints above are in the database since migration `20261122150000_check_constraints` (Prisma's schema cannot declare them, so it is hand-written SQL). The app code still checks first and gives a clear error: `InventoryService.reserve` locks the row with `SELECT FOR UPDATE` and checks availability, and `adjustStock` rejects adjustments that would go below `reserved + unavailable`. Stock settles when an order ships: `InventoryService.settleShipment` decrements `on_hand` and the held part of `reserved` in **one** `UPDATE` under the row lock (the database checks the rules at the end of a statement, so both numbers must change together). Its `STOCK_MISMATCH` refusal (`on_hand` too low) is now a second line of defence: with the constraint in place the shelf count can no longer drop below what is held, so a bad count cannot be written in the first place.

---

### 3.8 inventory_reservations

Temporary stock holds created at checkout, released on expiry or cancellation.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| variant_id | UUID | FK → product_variants.id, NOT NULL | |
| order_id | UUID | FK → orders.id, NULL | Set when order is created |
| qty | INT | NOT NULL | Quantity reserved |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'held' | held, committed, released, expired, fulfilled |
| expires_at | TIMESTAMPTZ | NOT NULL | 30 min for UPI; 24 hours for COD (for COD this is only a review window: the expiry job does not release COD holds) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `variant_id`, `order_id`, `status + expires_at` (for expiry worker)  
**Constraint:** `qty > 0`

> **Implementation status (2026-11-22):** A reservation is created `held`. Confirming the order makes it `committed`; shipping makes it `fulfilled` (the units have left `on_hand`); cancelling makes it `released`; the expiry worker makes a non-COD `held` reservation past `expires_at` `expired`. Cash-on-delivery holds are never expired by the worker: they stay until an admin confirms, ships or cancels the order.

---

### 3.9 cart_items

Server-side cart. Prices are NOT stored — recalculated from variant on every read.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| user_id | UUID | FK → users.id, NOT NULL | ON DELETE CASCADE |
| variant_id | UUID | FK → product_variants.id, NOT NULL | |
| quantity | INT | NOT NULL, DEFAULT 1 | |
| added_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `user_id`, UNIQUE(`user_id`, `variant_id`)  
**Constraint:** `quantity > 0`  
**Note:** No price column — server joins with product_variants.price_paise at read time to prevent stale prices.

---

### 3.9b wishlist_items

The colours (variants) a customer saved with the heart. Nothing but the link is stored: price, stock and whether the product is still sold are read live.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | generated by the app (Prisma `uuid()`), no database default |
| user_id | UUID | FK → users.id, NOT NULL | ON DELETE CASCADE |
| variant_id | UUID | FK → product_variants.id, NOT NULL | ON DELETE CASCADE (a deleted colour leaves every list) |
| added_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | newest first in the list |

**Indexes:** `user_id`, UNIQUE(`user_id`, `variant_id`)  
**Note:** the unique key is the real guard against saving a colour twice: two taps at once make the second insert fail, and the API answers that cleanly (409 for add, "saved" for toggle) instead of a 500. Migration `20261122000000_add_wishlist`.

---

### 3.10 orders

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| public_number | VARCHAR(20) | UNIQUE, NOT NULL | "JUH-20261115-0001" |
| user_id | UUID | FK → users.id, NOT NULL | |
| status | VARCHAR(30) | NOT NULL, DEFAULT 'placed' | See state machine |
| payment_mode | VARCHAR(20) | NOT NULL | "upi", "cod" |
| payment_status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | pending, initiated, success, failed, expired, cod_pending, refund_pending, refunded |
| subtotal_paise | INT | NOT NULL | Sum of line items |
| discount_paise | INT | NOT NULL, DEFAULT 0 | Coupon/promo (future) |
| shipping_paise | INT | NOT NULL | Shipping charge |
| tax_paise | INT | NOT NULL | GST or tax amount |
| total_paise | INT | NOT NULL | Final payable |
| address_snapshot | JSONB | NOT NULL | Frozen copy of delivery address |
| notes | TEXT | NULL | Customer delivery instructions |
| idempotency_key | VARCHAR(100) | UNIQUE, NOT NULL | Prevents duplicate orders |
| confirmed_at | TIMESTAMPTZ | NULL | |
| dispatched_at | TIMESTAMPTZ | NULL | |
| shipped_at | TIMESTAMPTZ | NULL | |
| delivered_at | TIMESTAMPTZ | NULL | |
| cancelled_at | TIMESTAMPTZ | NULL | |
| cancellation_reason | VARCHAR(255) | NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `public_number` (unique), `user_id`, `status`, `payment_status`, `created_at`, `idempotency_key` (unique)  
**Constraints:** All paise fields `>= 0`, `total_paise = subtotal_paise - discount_paise + shipping_paise + tax_paise`

**Order statuses:** `placed`, `confirmed`, `dispatched`, `shipped`, `delivered`, `cancelled`, `return_requested`, `return_approved`, `return_rejected`, `returned`, `refund_pending`, `refunded`

> **Implementation status (2026-11-22):**
> - `public_number` is `JUH-YYYYMMDD-NNNN`, where `NNNN` comes from the PostgreSQL sequence `order_number_seq` (`nextval`). It counts across all days (it does not restart daily), is safe for orders placed at the same moment, and can skip a number when an order fails after taking one. Orders placed before the rename may carry the old `SAJ-` prefix and are left unchanged.
> - `cancellation_reason` is stored for both customer cancellations and admin cancellations (the admin status endpoint requires a reason when cancelling).
> - Statuses after `delivered` (returns and refunds) exist in the schema and state machine, and the admin status endpoint would accept those transitions, but there is no customer return flow, no admin UI, and no restock or refund side effects yet.

---

### 3.11 order_items

Snapshot of what was ordered. Prices frozen at time of purchase.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| order_id | UUID | FK → orders.id, NOT NULL | ON DELETE CASCADE |
| variant_id | UUID | FK → product_variants.id, NOT NULL | Reference (may change later) |
| product_title | VARCHAR(255) | NOT NULL | Snapshot |
| variant_name | VARCHAR(100) | NULL | Snapshot |
| sku | VARCHAR(50) | NOT NULL | Snapshot |
| qty | INT | NOT NULL | |
| unit_price_paise | INT | NOT NULL | Price per unit at time of order |
| tax_paise | INT | NOT NULL, DEFAULT 0 | Tax per unit |
| total_paise | INT | NOT NULL | qty × (unit_price_paise + tax_paise) |
| product_image_url | VARCHAR(500) | NULL | Thumbnail snapshot for order history |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `order_id`, `variant_id`  
**Constraints:** `qty > 0`, `unit_price_paise > 0`

---

### 3.12 payments

Payment attempts and results. One order may have multiple attempts (retry after failure).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| order_id | UUID | FK → orders.id, NOT NULL | |
| gateway | VARCHAR(50) | NOT NULL | "razorpay", "cashfree" |
| provider_order_id | VARCHAR(100) | NULL | Gateway's order ID |
| provider_payment_id | VARCHAR(100) | NULL | Gateway's payment ID |
| method | VARCHAR(30) | NULL | "upi", "cod" |
| amount_paise | INT | NOT NULL | |
| currency | VARCHAR(3) | NOT NULL, DEFAULT 'INR' | |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | pending, initiated, success, failed, expired |
| failure_reason | VARCHAR(255) | NULL | Gateway error message |
| paid_at | TIMESTAMPTZ | NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `order_id`, `provider_order_id`, `provider_payment_id`, `status`  
**Constraint:** `amount_paise > 0`

---

### 3.13 shipments

Tracking info. Pilot: admin manually enters carrier + tracking ID.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| order_id | UUID | FK → orders.id, NOT NULL | |
| carrier | VARCHAR(100) | NULL | "India Post", "DTDC", "Delhivery" |
| tracking_id | VARCHAR(100) | NULL | Carrier tracking number |
| tracking_url | VARCHAR(500) | NULL | Full tracking URL |
| status | VARCHAR(30) | NOT NULL, DEFAULT 'pending' | pending, dispatched, in_transit, out_for_delivery, delivered, rto |
| estimated_delivery | DATE | NULL | |
| dispatched_at | TIMESTAMPTZ | NULL | |
| delivered_at | TIMESTAMPTZ | NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `order_id`, `tracking_id`, `status`

---

### 3.14 returns

Return requests linked to orders.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| order_id | UUID | FK → orders.id, NOT NULL | |
| order_item_id | UUID | FK → order_items.id, NOT NULL | Which item is being returned |
| qty | INT | NOT NULL | Quantity being returned |
| reason | VARCHAR(255) | NOT NULL | damaged, wrong_product, not_as_described, other |
| reason_detail | TEXT | NULL | Customer's description |
| status | VARCHAR(30) | NOT NULL, DEFAULT 'requested' | requested, approved, rejected, received, completed |
| admin_notes | TEXT | NULL | Internal notes |
| requested_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| resolved_at | TIMESTAMPTZ | NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `order_id`, `status`  
**Constraint:** `qty > 0`

---

### 3.15 refunds

Refund records tied to returns or cancellations.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| order_id | UUID | FK → orders.id, NOT NULL | |
| return_id | UUID | FK → returns.id, NULL | NULL for cancellation refunds |
| payment_id | UUID | FK → payments.id, NOT NULL | Original payment being refunded |
| gateway_refund_id | VARCHAR(100) | NULL | Gateway's refund ID |
| amount_paise | INT | NOT NULL | Refund amount |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | pending, processing, success, failed |
| reason | VARCHAR(255) | NULL | |
| initiated_by | UUID | FK → admin_users.id, NOT NULL | Admin who approved |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `order_id`, `return_id`, `payment_id`, `gateway_refund_id`, `status`  
**Constraint:** `amount_paise > 0`

---

### 3.16 admin_users

Staff accounts with role-based access.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| user_id | UUID | FK → users.id, NOT NULL, UNIQUE, ON DELETE RESTRICT | The login this staff member signs in with. Every admin has exactly one login and a login is at most one admin. |
| phone | VARCHAR(15) | UNIQUE, NOT NULL | A copy of the login's number, kept equal by `db:create-admin`. **Not used to find the admin**: `user_id` is. |
| name | VARCHAR(100) | NOT NULL | |
| email | VARCHAR(255) | NULL | |
| role | VARCHAR(30) | NOT NULL | owner, catalog_editor, fulfillment_operator, support (CHECK) |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | active, suspended (CHECK). A suspended admin signs in as an ordinary customer. |
| last_login_at | TIMESTAMPTZ | NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `user_id` (unique), `phone` (unique), `role`, `status`

> **Implementation status (item 69, migration `20261126120000_admin_user_link`):** an admin used to be two unconnected records that only shared a phone number. `admin_users.user_id` now links the staff record to its login. The migration made a login for every admin that had none, filled `user_id` from the phone number once (an existing login with the same number is reused, so the history already recorded under it keeps its name), then made the column required, unique and a foreign key. Everything that needs "who is this admin" now follows the link: sign-in and token refresh (`AuthService.findActiveAdmin`), and the names in order and stock history (`resolveActors`, one query through the `User.adminUser` relation). `refunds.initiated_by` still points at `admin_users.id`, which now maps to exactly one login, so an audit entry and a refund name the same person. `npm run db:create-admin` makes the login and the staff record together and can be run again to correct a name or role. Tested against a real Postgres (`database/admin-link.spec.ts`) and end to end through the API.

---

### 3.17 audit_events

Immutable log of all admin and system mutations.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| actor_type | VARCHAR(20) | NOT NULL | "admin", "system", "customer" |
| actor_id | UUID | NULL | The acting person's **users.id** (the login id; the JWT `sub`). For admin actions it is NOT `admin_users.id`; the admin record is found through `admin_users.user_id` |
| action | VARCHAR(50) | NOT NULL | "product.created", "inventory.adjusted", "order.confirmed" |
| entity_type | VARCHAR(50) | NOT NULL | "product", "inventory", "order" |
| entity_id | UUID | NOT NULL | |
| before_state | JSONB | NULL | State before change |
| after_state | JSONB | NULL | State after change |
| metadata | JSONB | NULL | Additional context (reason, IP, etc.) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `entity_type + entity_id`, `actor_id`, `action`, `created_at`  
**Note:** Append-only table. Never update or delete rows.

---

### 3.18 webhook_events

Inbound webhook payloads for idempotent processing.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | |
| provider | VARCHAR(50) | NOT NULL | "razorpay", "cashfree" |
| provider_event_id | VARCHAR(200) | UNIQUE, NOT NULL | Deduplicate by this |
| event_type | VARCHAR(100) | NOT NULL | "payment.captured", "payment.failed" |
| payload | JSONB | NOT NULL | Raw webhook body |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'received' | received, processed, failed |
| processed_at | TIMESTAMPTZ | NULL | |
| error_message | TEXT | NULL | If processing failed |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:** `provider_event_id` (unique), `provider + event_type`, `status`, `created_at`

---

### 3.19 reviews

A customer's rating of a saree, with an optional title and text. Migration `20261211000000_add_reviews`.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK | generated by the app (Prisma `uuid()`) |
| product_id | UUID | FK → products.id, NOT NULL | ON DELETE CASCADE (a deleted saree takes its reviews with it) |
| user_id | UUID | FK → users.id, NOT NULL | ON DELETE RESTRICT |
| order_id | UUID | FK → orders.id, NULL | ON DELETE SET NULL. The delivered order that made the customer a buyer; `verified` in the API means this is set |
| rating | INT | NOT NULL, CHECK 1–5 | constraint `reviews_rating_check` |
| title | VARCHAR(100) | NULL | |
| body | TEXT | NULL | the API limits it to 2000 characters |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'published' | `published` (shown and counted) or `hidden` (muted by an admin) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | newest first in the list; also the paging cursor |
| updated_at | TIMESTAMPTZ | NOT NULL | |

**Indexes:** UNIQUE(`product_id`, `user_id`), (`product_id`, `status`, `created_at`), `user_id`  
**Notes:**
- The unique key is the real guard against a second review of the same saree: two requests at once make the second insert fail, and the API answers 409 `ALREADY_REVIEWED` instead of a 500.
- "Only after delivery" is an application rule, not a database one: the API creates a review only when the customer has an order with status `delivered` that contains the saree (403 `MUST_PURCHASE_BEFORE_REVIEWING` otherwise).
- Hiding keeps the row (`status = 'hidden'`, left out of the list, the average and the count); an admin delete or the customer's own delete removes it, after which the customer may write a new one.
- `status` is not yet in the allowed-values constraints of section 6 (a typo would be accepted by the database), and the paging cursor is the creation time alone, so two reviews created in the same instant could be split across pages. Both are small and known.

---

## 4. Key Relationships

```
users ──1:N──> addresses
users ──1:N──> cart_items
users ──1:N──> orders
users ──1:N──> reviews

categories ──1:N──> products

products ──1:N──> product_variants
products ──1:N──> product_media
products ──1:N──> reviews

product_variants ──1:1──> inventory
product_variants ──1:N──> inventory_reservations
product_variants ──1:N──> cart_items
product_variants ──1:N──> order_items

orders ──1:N──> order_items
orders ──1:N──> payments
orders ──1:N──> shipments
orders ──1:N──> returns
orders ──1:N──> refunds
orders ──1:N──> inventory_reservations
orders ──1:N──> reviews (order_id, optional)

returns ──1:N──> refunds

admin_users ──1:N──> refunds (initiated_by)
admin_users ──1:N──> audit_events (actor_id)
```

---

## 5. Indexing Strategy

| Table | Index | Type | Purpose |
|---|---|---|---|
| users | phone | UNIQUE | Login lookup |
| products | slug | UNIQUE | URL routing |
| products | category_id, publish_status | COMPOSITE | Catalog filtering |
| product_variants | sku | UNIQUE | Inventory operations |
| product_variants | product_id, active | COMPOSITE | Product detail query |
| inventory | variant_id | PK | Direct stock lookup |
| inventory_reservations | status, expires_at | COMPOSITE | Expiry worker query |
| orders | user_id, created_at | COMPOSITE | Customer order history |
| orders | public_number | UNIQUE | Customer lookup |
| orders | status, created_at | COMPOSITE | Admin order dashboard |
| payments | provider_payment_id | BTREE | Webhook reconciliation |
| webhook_events | provider_event_id | UNIQUE | Idempotent processing |
| audit_events | entity_type, entity_id | COMPOSITE | Entity history lookup |
| reviews | product_id, user_id | UNIQUE | One review per customer per saree |
| reviews | product_id, status, created_at | COMPOSITE | A saree's published reviews, newest first |
| reviews | user_id | BTREE | A customer's reviews |

---

## 6. Data Integrity Rules

> **Implementation status (2026-11-22):** Every rule marked `CHECK` here and in section 3 is enforced by the database (migration `20261122150000_check_constraints`, 15 named constraints `chk_<table>_<rule>`): non-negative stock and `reserved + unavailable <= on_hand`; `qty`/`quantity` above 0 on reservations, cart items, order items and returns; `price_paise > 0` and `compare_at_paise` above the price; order amounts `>= 0` and `total = subtotal - discount + shipping + tax`; `unit_price_paise > 0` on order items; `amount_paise > 0` on payments and refunds. A write that breaks one fails with Postgres error `23514` (check violation); the app surfaces that as a 500 and logs the constraint name, because the app's own checks should have stopped it first (that means a bug). Unique constraints, foreign keys and the `SELECT FOR UPDATE` reservation lock are in place too. Tested against a real Postgres: `apps/api/src/database/check-constraints.spec.ts` (`DB_TESTS=1`, run in CI). Not implemented: the per-item total formula `qty × (unit_price + tax)` from section 3.11.

> **Allowed values (item 71, migration `20261126130000_status_check_constraints`):** the "status" style columns are now limited by the database to the lists in `packages/shared` (10 constraints `chk_<table>_<column>_allowed`): `users.status`, `products.publish_status`, `product_media.type`, `inventory_reservations.status`, `orders.status`, `orders.payment_status`, `orders.payment_mode`, `shipments.status`, `admin_users.role` and `admin_users.status`. A value that is not on the list (a typo like `deliverd`) is refused with Postgres error `23514` naming the constraint. Before adding the rules the migration checks the existing rows and, if any holds another value, stops and lists every such column with the query that finds the rows, changing nothing. **Adding a status later means changing the shared enum AND adding a migration that replaces the constraint**; a test (`database/status-check-constraints.sync.spec.ts`) reads the migration and fails if its lists differ from the enums. Not covered yet, on purpose: `payments.status`, `returns.status`, `refunds.status`, `webhook_events.status` (nothing writes to those tables; their lists are set when the features are built). **Still open:** tax. `tax_paise` is always 0 and prices are tax-inclusive, so what an invoice must show needs an accountant (tracker item 71, second half).

| Rule | Enforcement |
|---|---|
| Stock cannot go negative | CHECK constraint: `on_hand >= 0`, `reserved >= 0` |
| Reserved cannot exceed on_hand | CHECK: `reserved + unavailable <= on_hand` |
| Reservation is atomic | `SELECT FOR UPDATE` + single transaction |
| One cart entry per variant per user | UNIQUE(`user_id`, `variant_id`) |
| Order prices are immutable | Snapshot in `order_items`, not joined from product |
| Address is frozen at order time | `address_snapshot` JSONB on orders |
| No duplicate webhook processing | UNIQUE on `provider_event_id` |
| No duplicate order creation | UNIQUE on `idempotency_key` |
| Refund ≤ payment amount | Application-level check before insert |
| Valid state transitions only | Application-level state machine validation |
| One review per customer per saree | UNIQUE(`product_id`, `user_id`) |
| Rating is 1 to 5 | CHECK `reviews_rating_check` (and the API) |
| Only buyers review | Application-level: a delivered order containing the saree |

---

## 7. Migration Strategy

- All schema changes via Prisma migrations (versioned, reversible)
- Every migration tested with rollback in staging before production
- Destructive changes (column drops) deferred to separate migration after verification
- Seed script for development with sample categories, products, variants, and inventory

> **Implementation status (2026-11-22):** Three migrations exist: `20261113122754_init` (all 18 tables), `20261122120000_order_number_sequence` (the `order_number_seq` sequence, created by hand-written SQL because Prisma's schema cannot declare sequences; it starts after the highest existing order number). After pulling, run `npx prisma migrate deploy` to apply new migrations locally (it needs no extra database permission) and `npx prisma generate` if the schema changed; use `npx prisma migrate dev --name <name>` only to create a new migration, which needs a database user allowed to create databases (the shadow database). Prisma does not report the sequence as schema drift. A third migration, `20261122150000_check_constraints`, adds the `CHECK` constraints (section 6). It first checks the existing rows and, if any break a rule, stops with a message that lists them and the query that finds them, without changing any data. After you fix the rows run `npx prisma migrate resolve --rolled-back 20261122150000_check_constraints` (Prisma refuses to continue after a failed migration until you do) and then `npx prisma migrate deploy` again. Never point `--shadow-database-url` at a database you want to keep: Prisma wipes it.
>
> **Later migrations (2026-12):** `20261211000000_add_reviews` adds the `reviews` table (section 3.19). The list of migrations in the folder `apps/api/prisma/migrations/` is the full history; each is applied with `prisma migrate deploy` (locally) or the deploy step (production).

> **Migrations since then:** `20261122000000_add_wishlist`, `20261126120000_admin_user_link` (item 69) and `20261126130000_status_check_constraints` (item 71) bring the count to six. Each migration runs in its own transaction, so if the last one stops on its pre-flight check the earlier ones stay applied. To recover after fixing the rows: `npx prisma migrate resolve --rolled-back 20261126130000_status_check_constraints`, then `npx prisma migrate deploy`.
