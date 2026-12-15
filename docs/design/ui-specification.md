# Juhar — UI Design Specification

**Version:** 2.1  
**Date:** 17 November 2026  
**Status:** Finalized (13 screens implemented, 9 deferred)

---

## 1. Design Philosophy

**Clean, simple, functional — not decorative.**

Every element earns its place. If removing something doesn't hurt the user experience, remove it.

### Core Principles

1. **Clarity over decoration** — no ornamental borders, no gradient overloads, no unnecessary illustrations
2. **Whitespace is a feature** — let content breathe, don't fill every pixel
3. **Content-first** — product photos are the hero, not the UI
4. **Obvious navigation** — user should never wonder "where do I tap?"
5. **Subtle luxury** — premium feeling through spacing, typography, and restraint, not through textures or busy patterns
6. **One action per screen** — clear primary CTA, no decision overload
7. **Purposeful animations** — smooth micro-interactions that serve function, not decoration

### Anti-Patterns (DO NOT)

- No busy backgrounds or patterns
- No decorative icons that don't serve a function
- No marketing language in UI (avoid "MASTERPIECES", "ARTISANAL LOOM HERITAGE")
- No oversized hero sections that push content below the fold
- No trust badges cluttering every screen — one subtle mention is enough
- No gradient overlays on everything
- No uppercase text everywhere — use sparingly (badges/buttons only)
- No emoji as icons — use a proper icon set
- No parallax, bouncing badges, or decorative animations

### Reference Apps (for feel, not to copy)

- **Muji** — minimal, lots of whitespace
- **Uniqlo** — clean grid, simple product cards
- **Apple Store** — generous spacing, clear hierarchy
- **Zara** — photography-first, almost no UI decoration

---

## 2. Brand Identity

| Attribute | Value |
|-----------|-------|
| **Name** | Juhar (ଜୁହାର୍) |
| **Meaning** | "Greetings" — a traditional tribal salutation |
| **Tagline** | A Tradition Worth Wearing |
| **Legal Name** | JUHAR TEXTILES |
| **Positioning** | Clean, modern handloom — not traditional/ornate |
| **Feeling** | Calm confidence. Like walking into a well-curated boutique. |
| **Target** | Women 25-55, semi-urban India, buying ₹1,500–₹12,000 sarees |
| **Tone** | Warm, trustworthy, understated, never loud |

---

## 3. Color Palette

Tight palette — 3 brand colors + neutrals. No rainbow.

### Brand Colors

| Token | Hex | Swatch | Usage |
|-------|-----|--------|-------|
| Primary | `#8B3A4A` | 🟤 Soft Burgundy | CTAs, active states — **max 2 elements per screen** |
| Primary Dark | `#6B1D2A` | 🟤 Deep Burgundy | Pressed/hover states |
| Accent | `#B5956B` | 🟡 Warm Bronze | Prices, highlights, subtle badges |

### Neutrals

| Token | Hex | Usage |
|-------|-----|-------|
| Background | `#FAFAF7` | App background — warm off-white |
| Surface | `#FFFFFF` | Cards, inputs, modals |
| Text Primary | `#1A1A1A` | Headings, product names |
| Text Secondary | `#6B6B6B` | Descriptions, metadata |
| Text Tertiary | `#999999` | Timestamps, hints, placeholders |
| Border | `#EEEEEE` | Hairline dividers, card borders |

### Functional Colors

| Token | Hex | Usage |
|-------|-----|-------|
| Success | `#3D8B63` | Muted green — in stock, delivered, confirmed |
| Warning | `#D4923A` | Muted amber — low stock, pending |
| Error | `#C44A4A` | Muted red — out of stock, errors, cancelled |

### Color Rules

- Primary burgundy appears on **maximum 2 elements per screen** (typically: CTA button + one highlight)
- Everything else is neutral (greys, whites)
- Background is always `#FAFAF7` in the light theme, never pure white `#FFFFFF`
- Cards are `#FFFFFF` in the light theme to create subtle contrast against the warm background
- No color used purely for decoration
- The values in this section are the **light theme**. Every neutral and status token also has a dark value; see section 3a

---

## 3a. Theming & Dark Mode

> **Implementation status (2026-11-22):** Implemented in the mobile app, the customer website and the admin panel (which has its own switch, see below). The default is always light; the OS appearance setting is not followed yet.

Every colour is a **semantic token** with a light value and a dark value. Screens ask for the token (`surface`, `text-primary`, `border`, ...) and never for a literal colour, so a theme switch changes every screen at once. The brand colours and the functional colours (success, warning, error) are identical in both themes.

### Token values

| Token | Light | Dark | Notes |
|-------|-------|------|-------|
| Background | `#FAFAF7` | `#121212` | App/page background |
| Surface | `#FFFFFF` | `#1E1E1E` | Cards, inputs, modals, tab bar, header |
| Surface alt | `#F4F4F1` | `#1A1A1A` | Item previews, summary banners. Web: `surface-container-low` |
| Surface muted | `#E8E8E5` | `#2C2C2C` | Dividers, placeholder pills, toggle track. Web: `surface-container-high` |
| Text primary | `#1A1A1A` | `#EAEAEA` | Headings, product names |
| Text secondary | `#6B6B6B` | `#A0A0A0` | Descriptions, metadata |
| Text tertiary | `#999999` | `#666666` | Timestamps, hints, placeholders |
| Border | `#EEEEEE` | `#2C2C2C` | Hairlines, card borders |
| Primary / Primary Dark / Accent | `#8B3A4A` / `#6B1D2A` / `#B5956B` | same | Brand: unchanged |
| Success / Warning / Error | `#3D8B63` / `#D4923A` / `#C44A4A` | same | Functional: unchanged |
| Accent text on tint (`accentDark`) | `#795E38` | `#C4A060` | Delivered/COD badge text |
| Toast background | `#1A1A2E` | `#2A2A3E` | |

Status pills use paired background/text tokens in both themes:

| Status token | Light (bg / text) | Dark (bg / text) |
|--------------|-------------------|------------------|
| Confirmed | `#FFF8E1` / `#F57F17` | `#2D2A1A` / `#FFD54F` |
| Dispatched, Shipped | `#FFF3E0` / `#E65100` | `#2D2316` / `#FFB74D` |
| Delivered | `#E8F5E9` / `#2E7D32` | `#1A2D1E` / `#66BB6A` |
| Cancelled | `#FCE4EC` / `#C62828` | `#2D1A1E` / `#EF5350` |

Source of truth: mobile `apps/mobile/src/theme/colors.ts` (`lightColors`, `darkColors`); web `apps/web/src/app/globals.css` (`:root` and `.dark`).

### Mechanism

| | Mobile | Web |
|---|--------|-----|
| Tokens | `lightColors` / `darkColors` objects | CSS variables holding RGB channels (e.g. `--color-primary: 139 58 74`) |
| Usage | `const { colors } = useTheme()` and `createStyles(colors)` | Tailwind classes (`bg-surface`, `text-text-primary`, `border-border`), mapped to `rgb(var(--color-...) / <alpha-value>)` so opacity modifiers like `bg-surface/80` work |
| Switching | `ThemeProvider` state | `dark` class on `<html>` (`darkMode: 'class'`) |
| Persistence | `AsyncStorage` key `juhar_theme` | `localStorage` key `juhar_theme` |
| First paint | Starts light, then applies the saved choice (a brief light flash is possible) | Inline script in `<head>` adds the `dark` class before first paint (no flash) |
| Browser chrome | Status bar style follows the theme | `theme-color` meta follows the toggle (`#FAFAF7` / `#121212`) |

### Where the toggle lives

| Surface | Placement |
|---------|-----------|
| Mobile, logged in | Account screen, Preferences card: a "Dark Mode" row with a switch |
| Mobile, logged out | Sun/moon icon button at the right of the Account header, so guests can switch too |
| Web, any width | Sun/moon icon button in the Header (on a phone it is the only button there, so logged-out visitors can switch) |
| Admin panel | Sun/moon icon button in the top bar, right of the page actions; the login page follows the saved choice but has no button |
| Web, logged in | Toggle row in the Account page menu |

### Rules for building screens

1. **Use tokens, never literals, for surfaces and text.** No `bg-white`, `#fff` or hard-coded hex on a surface or text colour; both themes must stay readable.
2. **Overlays on product photos** (wishlist/share buttons, origin and "GI CERTIFIED LOOM" badges) use the surface token with opacity (`bg-surface/80` to `bg-surface/90`; mobile `surfaceOverlay`), so their text stays readable in both themes. A fixed white overlay with token text becomes unreadable in dark mode.
3. **Status colours** always come from the paired status tokens above.
4. **Allowed fixed colours:** white text or icons on the burgundy primary, the white switch thumb, the WhatsApp green, and product colour swatches (they depict the real product colour). A swatch has a thin outline so a black one does not vanish on the dark page (nor a white one on the light), and the selected tick sits on a dark disc so it shows on any colour.
5. **Check both themes** before shipping a screen, including empty, error and loading states.

### Known gaps

- No "follow system appearance" default.
- The Welcome slides define their own light/dark background pairs, and the product screen maps colour names to swatch hex values (both checked in dark mode: fine).

---

## 4. Typography

**Two fonts only:** Noto Serif (headlines) + DM Sans (everything else).

Both are from the same design family — they pair perfectly.

### Type Scale

| Style | Font | Size | Weight | Line Height | Usage |
|-------|------|------|--------|-------------|-------|
| Page Title | Noto Serif | 24px | 400 | 32px | Screen titles, hero text |
| Section Title | Noto Serif | 18px | 400 | 26px | Section headings |
| Product Title | DM Sans | 16px | 500 (Medium) | 22px | Product names, card titles |
| Body | DM Sans | 14px | 400 (Regular) | 22px | Descriptions, general text |
| Caption | DM Sans | 12px | 400 (Regular) | 18px | Metadata, timestamps, hints |
| Price | DM Sans | 18px | 700 (Bold) | 24px | Current price |
| Price Strike | DM Sans | 14px | 400 (Regular) | 20px | Original/MRP price, strikethrough |
| Button | DM Sans | 14px | 600 (Semibold) | 20px | Button labels |
| Badge | DM Sans | 11px | 600 (Semibold) | 14px | Status pills, small tags |
| Tab Label | DM Sans | 10px | 500 (Medium) | 14px | Bottom tab bar labels |

### Typography Rules

- **Noto Serif** — headlines only. Never for body, buttons, labels, or badges.
- **Uppercase** — ONLY for badge text and button labels. Nowhere else.
- **Letter spacing** — normal everywhere. No wide tracking.
- **Max 3 font sizes** visible on any single screen.
- **Text alignment** — left-aligned always. Center only for empty states and success screens.

---

## 5. Spacing

### Spacing Scale

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Tight gaps — badge internal padding, inline icon spacing |
| sm | 8px | Small gaps — icon + text, label above input |
| md | 16px | Standard — screen margins, gap between elements |
| lg | 24px | Section padding, card internal padding |
| xl | 32px | Gap between sections |
| 2xl | 48px | Major section breaks |
| gutter | 12px | Product grid gap between cards |

### Spacing Rules

- Screen margins: always **16px** on both sides
- Sections separated by **whitespace (32px)**, not divider lines
- Card internal padding: **16-24px**
- Consistent **12px gap** in product grids
- Touch targets: minimum **44px height**

---

## 6. Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| sm | 6px | Inputs, small buttons |
| md | 12px | Cards, modals, product images |
| lg | 16px | Bottom sheets, large containers |
| full | 9999px | Pills, badges, avatars, stepper buttons, color swatches |

---

## 7. Elevation

**Pick ONE style per element — never combine border + shadow.**

| Style | CSS/Value | When to use |
|-------|-----------|-------------|
| Hairline border | `1px solid #EEEEEE` | Default for cards, list items, inputs |
| Subtle shadow | `0 2px 8px rgba(0,0,0,0.06)` | Floating elements: sticky bars, bottom sheets, FABs |
| None | No border, no shadow | Content that doesn't need visual separation |

### Elevation Rules

- **Never** use border AND shadow together on the same element
- Cards: hairline border (default)
- Sticky bottom bars (cart CTA, checkout): subtle shadow
- Bottom sheets: subtle shadow + backdrop dim (`rgba(0,0,0,0.3)`)

---

## 8. Icons

**Icon Set: Lucide** ([lucide.dev](https://lucide.dev))

| Attribute | Value |
|-----------|-------|
| Package | `lucide-react-native` (mobile), `lucide-react` (web/admin) |
| Style | Clean, 2px stroke, minimal |
| Size (UI) | 20px |
| Size (Tab Bar) | 24px |
| Color | Matches text color (primary text or secondary grey) |
| Active state | Filled variant — tab bar active only |
| Inactive state | Outlined — everything else |

### Icon Rules

- No emoji anywhere in the final UI
- Consistent 2px stroke weight across all icons
- Icons are functional — every icon must represent an action or status
- No decorative icons

---

## 9. Component Patterns

### 9.1 Product Card

The most important component in the app. Keep it extremely clean.

```
┌─────────────────────┐
│                     │
│    Product Image    │  ← 3:4 ratio, fills width, 12px radius
│    (no overlays)    │
│                     │
├─────────────────────┤
│ Product Name        │  ← 16px, medium, 1 line max
│ ₹3,500  ₹4,500     │  ← price bold, compare strikethrough
│ Only 3 left         │  ← 12px, muted red (only if low stock)
└─────────────────────┘
```

- NO badges overlaying the image
- NO category labels on the card
- NO icons on the card (no heart, no cart)
- Tap entire card to navigate to detail
- Hairline border, 12px radius

### 9.2 Buttons

| Type | Style | Usage |
|------|-------|-------|
| Primary | Solid `#8B3A4A` bg, white text, full-width, 48px height | Main CTA (1 per screen) |
| Secondary | 1px border `#8B3A4A`, no fill, burgundy text | Secondary actions |
| Ghost | No border, no fill, burgundy text | Tertiary actions (links) |
| Disabled | 40% opacity of any above | Inactive state |

- All buttons: 6px border radius, 14px semibold text
- All buttons: press feedback animation (scale 0.97)

### 9.3 Input Fields

```
LABEL                    ← 12px, text secondary, above input
┌─────────────────────┐
│ Placeholder text    │  ← 14px, text tertiary
└─────────────────────┘
```

- 1px border `#EEEEEE`, 6px radius
- 48px height (touch friendly)
- Label above (not floating label)
- Focus: border changes to `#8B3A4A`
- Error: border `#C44A4A` + error message below in 12px red

### 9.4 Bottom Tab Bar

```
┌──────┬──────┬──────┬──────┬──────┐
│ Home │ Shop │ Cart │Orders│Account│
│  ○   │  ○   │ ○ ²  │  ○   │  ○   │
└──────┴──────┴──────┴──────┴──────┘
```

- 5 tabs: Home, Shop, Cart, Orders, Account
- **A floating glass bar**: fits the screen width, inset 16px from each side of a phone (on a wide screen or browser window it stops at 520px and stays centred), lifted at least 12px above the bottom (more where the phone draws a home bar or navigation buttons, so it is never covered), fully rounded ends (radius 32), thin edge line
- **Frosted glass**: the bar is translucent and blurs what is behind it, so product cards and text show through softly as the screen scrolls under it (a warm ivory tint over the blur in light mode, a dark tint in dark mode)
- **Solid ivory fallback**: where a live blur can make scrolling slow, the bar is a solid ivory bar (solid dark grey in dark mode) with a soft shadow, same shape. Used on Android, and on any phone where the person turned on "Reduce transparency"
- **Icons + small labels below** (always visible)
- Active: a soft pill behind the icon and label (burgundy at about 12% opacity; stronger in dark mode), filled icon + primary burgundy color + burgundy label
- Inactive: outlined icon + text tertiary + grey label
- Cart tab: small count badge (burgundy circle, white number)
- Height: 68px (the same on every phone; the gap below grows with the phone's bottom strip)
- Label size: 10px, medium weight
- The bar floats over the screens, so every screen leaves room under its last item, and sticky bars (Add to Bag, Proceed to Checkout, Write a Review) sit directly above it
- **Tab-switch animation**: the screens slide a little in the direction of the tab you pick; the pill grows in under the new tab and fades out under the old one, and the new icon gives a small bounce (about a quarter of a second). With the phone's "Reduce motion" on, the pill changes instantly
- **Tapping a tab always opens that tab's first screen** (Shop → the product list, Orders → the orders list, and so on), even when the customer is deep inside it

### 9.5 Navigation Header

```
┌───────────────────────────────────┐
│  ←    Page Title                  │
└───────────────────────────────────┘
```

- Back arrow (left) + page title (**left-aligned**, after back arrow)
- No decorative elements
- Background: `#FAFAF7` (same as app background)
- Bottom: hairline border, no shadow
- Height: 56px
- Title: 16px, DM Sans, medium weight

### 9.6 Status Badges

| Status | Background | Text Color |
|--------|------------|------------|
| Placed | `#E3F2FD` | `#1565C0` (blue) |
| Confirmed | `#FFF8E1` | `#F57F17` (amber) |
| Dispatched | `#FFF3E0` | `#E65100` (orange) |
| Shipped | `#FFF3E0` | `#E65100` (orange) |
| Delivered | `#E8F5E9` | `#2E7D32` (green) |
| Cancelled | `#FCE4EC` | `#C62828` (red) |

- Pill shape (full radius), 11px semibold uppercase text
- Horizontal padding 8px, vertical 3px

> **Implementation status (2026-11-22):** The table above is the original design. The shipped styles differ for two states and add the post-delivery states. Light values (dark values are in section 3a):
>
> | Status | Web list badge | Mobile list badge |
> |--------|----------------|-------------------|
> | Placed | `#E8E8E5` bg, `#8B3A4A` text (neutral + brand, not blue) | Same colours |
> | Confirmed | `#FFF8E1` / `#F57F17` | Same |
> | Dispatched | `#FFF3E0` / `#E65100` | Same |
> | Shipped | Dispatched colours | `#FFF3E0` / `#E65100` (same values) |
> | Delivered | Warm tint (`#FFDAAB` at 40%) bg, `#795E38` text (not green) | `accentBg` tint, `#795E38` text |
> | Cancelled | `#FCE4EC` / `#C62828` | Same |
> | Return requested, Return approved, Returned, Refund pending | Neutral placed style, labelled "Return requested", "Return approved", "Returned", "Refund pending" | No dedicated style: falls back to the Placed style with the status text (e.g. "RETURN REQUESTED") |
> | Return rejected | Cancelled style, "Return rejected" | Falls back as above |
> | Refunded | Delivered style, "Refunded" | Falls back as above |
>
> **Order detail (web):** a cancelled order shows a banner in the cancelled colours ("Order cancelled on {date}" plus the reason) instead of the progress timeline. A return or refund status shows a notice card (package icon + status label) above a timeline with all five delivery steps complete. The mobile order detail shows the cancelled banner but has no return/refund state yet.

### 9.7 Bottom Sheet

Used for: filters, sort options, address selection on larger screens

- Slides up from bottom with backdrop dim (`rgba(0,0,0,0.3)`)
- 16px top radius, white background
- Drag handle: 32px × 4px, `#DDDDDD`, centered, 8px from top
- Subtle shadow on the sheet

---

## 10. Animations & Interactions

**Rule: Every animation must serve a purpose.** If it's just decorative, remove it.

### Screen Transitions

| Interaction | Animation | Duration |
|-------------|-----------|----------|
| Stack push/pop | Native horizontal slide | 300ms |
| Tab switch | Content cross-fade | 200ms |

### Touch Feedback

| Interaction | Animation | Duration |
|-------------|-----------|----------|
| Button press | Scale down to 0.97, spring back | 100ms down, 200ms up |
| Card tap | Opacity to 0.85, restore on release | 100ms |

### Loading States

| Interaction | Animation | Duration |
|-------------|-----------|----------|
| Initial content load | Skeleton shimmer (grey placeholders) | Continuous until loaded |
| Pull to refresh | Custom branded spinner (burgundy dot or Juhar mark) | Until data loads |

### Cart Interactions

| Interaction | Animation | Duration |
|-------------|-----------|----------|
| Add to cart | Brief checkmark overlay on button, then restore text | 500ms |
| Quantity change | Number fade out + scale in new number | 150ms |
| Remove item | Row slides out to left, remaining items collapse up | 250ms |

### Order Status

| Interaction | Animation | Duration |
|-------------|-----------|----------|
| Status timeline | Dots/steps animate in staggered on screen load | 100ms each step |

### Overlays

| Interaction | Animation | Duration |
|-------------|-----------|----------|
| Bottom sheet open | Slide up from bottom + backdrop dim (`rgba(0,0,0,0.3)`) | 250ms |
| Bottom sheet close | Slide down + backdrop fade out | 200ms |

### Animation Rules

- 60fps minimum — if frames drop, remove the animation
- No parallax scrolling
- No hero image zoom effects
- No floating animated elements
- No spinners (use skeleton shimmer) — except pull-to-refresh branded spinner
- Ease curves: `ease-out` for enters, `ease-in` for exits
- Pulsing is not used on the splash screen any more (it has a loading bar)

### Implementation: `AnimatedUI.tsx`

Reusable animation components in `apps/mobile/src/components/AnimatedUI.tsx`:

| Component | Behaviour | Used In |
|---|---|---|
| `FadeInUp` | Fade in + slide up on mount (configurable delay, duration, distance) | Home, Explore, ProductDetail, Profile, OrderSuccess |
| `FadeIn` | Simple opacity fade-in | General use |
| `ScalePress` | Scale to 0.97 on press, spring back on release | Home hero, interactive cards |
| `StaggeredList` | Renders children with incremental delay | List animations |
| `BounceIn` | Spring scale 0→1 with opacity | OrderSuccess checkmark |
| `Pulse` | Subtle infinite scale pulse | (not currently used) |

---

## 11. Product Image Guidelines

| Attribute | Specification |
|-----------|--------------|
| Aspect ratio | 3:4 (portrait) |
| Border radius | 12px (md) |
| Background | Neutral/white product photography |
| Overlays | None — clean product photo only |
| Placeholder | Light grey (`#F0F0F0`) with subtle icon |
| Multiple images | Horizontal swipe, dot pagination below |
| Zoom | Pinch-to-zoom on detail screen |

> **Implementation status (item 51):** built. **Uploading (admin):** the product's edit page has a Photos section (number 4), and so does the Create Product page (also number 4, optional): there the pictures are chosen, checked and shown with the same cover badge, ← → and ✕ controls, and the sidebar preview shows the first one; they are uploaded one after another when the product is saved (the button reads "Uploading photo 2 of 3..."), and a photo the server refuses does not lose the others. The new product then opens on its edit page, which says how many photos went up (or how many could not). Choose or drag in JPG, PNG or WebP pictures (up to 10 MB each, at least 600 px on the shorter side, at most 10 per saree); they are uploaded one after another with "Uploading photo 2 of 3...", shrunk by the server and saved at once (they do not wait for "Save changes"). Each photo is a card with its small copy, a "Cover" badge on the first, its position, ← → buttons to move it earlier or later (drag-and-drop reordering is not built), a ✕ to remove it (with a confirmation), a **Description** box (alt text, optional) and a **Shows** menu: the whole saree, or one of its colours. A wrong pick is explained in words before anything is sent (wrong type, over 10 MB, too many) or by the server (too small, not really a picture). The admin's product list and order page show a small photo next to each saree. **Customers (website and app):** cards in Home, Shop, Wishlist, the bag, checkout review, orders, order page and the order-placed page show the small copy of the saree's photo (the colour's own photo in the bag, wishlist and orders when it has one, else the whole-saree photo, else the first). A saree with no photo yet keeps the soft grey box, never a broken-image icon; a photo that cannot load falls back to the same box. The saree page has a gallery: **website** main photo with ← → buttons and a thumbnail strip on a computer, swipe and dots on a phone (a swipe of under 40 px is a tap and does nothing); **app** a swipeable row of full-width photos with tappable dots. Choosing a colour that has its own photo jumps the gallery to it. The first photo loads at once, the rest when needed. The alt text of a photo is its description, else the saree's title. Pinch-to-zoom is not built. **Link previews:** the saree page's HTML carries the saree's title, a short line and the cover photo (`og:` and `twitter:` tags) so a pasted link can show them; chat apps differ in which image types they show, so this is untested in WhatsApp itself.

---

## 12. Web App & Responsive Design

**Status:** Implemented (`apps/web` — Next.js 14 App Router + Tailwind CSS)

The web app (`localhost:3001`) mirrors all mobile app features with responsive layouts:

| Breakpoint | Width | Grid Columns | Layout |
|------------|-------|-------------|-------|
| Mobile | < 640px | 2 product columns | App-like with bottom nav, sticky CTAs |
| Tablet (md) | 640–768px | 2–3 columns | Card grids, larger touch targets (h-14) |
| Desktop (lg) | 1024px+ | 4–5 columns | Full-width, side-by-side layouts, table views |

### 12.0 Website redesign (matches the app's screen designs)

The website now follows the same designs as the app (section 13), adapted to phones in a browser and to wide screens. Same colours, fonts and wordmark; nothing new is invented for the web.

- **Frame:** the JUHAR wordmark (`components/Wordmark.tsx`, light and dark versions in `public/brand/`) in the header. On a phone: theme switch on the left, the wordmark in the middle, the wishlist heart (with its count) on the right, and a **floating glass tab bar** at the bottom (Home, Shop, Cart, Orders, Account; the cart count shows as a badge). From the `lg` breakpoint: wordmark on the left, Home / Shop / Orders in the middle, and theme, search, wishlist, cart and account icons on the right; no tab bar.
- **Shapes:** pill buttons (`.btn-primary` filled, `.btn-outline` outlined, 52px tall), 14px cards, outlined pill chips. Titles use the normal text colour (`.page-title`, serif), and burgundy text that must be readable in dark mode uses `.text-brand` (a lighter rose `#D9909F` on dark). `full` in Tailwind's `borderRadius` is now a true circle.
- **Pictures:** the empty and sign-in pictures of the app (`components/art/*`, converted from the app's SVG components and coloured by `useArtColors`) are used on the empty Cart, Orders, Wishlist and Addresses pages (`components/EmptyState.tsx`), on the Log in and name pages and on Order placed.
- **Pages:** Home (pill search, three-slide banner, "Shop by Collection", "New Arrivals" in the shared `ProductCard`); Shop ("N Sarees", Filter and Sort pills); Product (photo with dots and thumbnails, colour swatches that show each colour's own photo, four promise icons, the peach Check Delivery card, folding Description / Product Details / Care Instructions / Shipping & Returns rows, **Add to Cart** that turns into **Go to Cart** and **Buy Now**, a green "Added to your cart" toast, "You May Also Like"); Cart (free-shipping card, item cards with the estimated delivery dates and **Move to Wishlist**, Price Details, "Proceed to Checkout · ₹total"); Checkout with the two-step header (`components/CheckoutSteps.tsx`: Address, Review & Payment), address cards with radio and Edit, Order Review with Cash on Delivery / Pay Online cards (the Razorpay flow is unchanged); Order placed (copy the order ID, summary, payment and price card, delivery dates); Orders (All / Active / Delivered / Cancelled tabs with counts, status pills, "Est. Delivery" chip); Order Details (status timeline with times, **Track Shipment**, cancelled card with Cancelled on / by / Reason and the refund strip, **Buy Again**, **Contact Support** by email, and the **Cancel this order?** sheet with a reason list, `components/CancelOrderModal.tsx`); Wishlist (cards with discount pill, fabric and colour chips, Add to Cart / Go to Cart); Account (burgundy profile card, the three tiles, Preferences with the Dark Mode switch, Help & Information rows that open the FAQ, About, Terms, Privacy and Data Deletion pages, Log Out); My Addresses.
- **Words:** "Cart" (not "Bag") everywhere on the website, as in the app.
- **Saree photos:** like the app, the website shows the first Home banner picture from the media bucket (R2) in place of EVERY saree photo (and of a missing one) while `BANNER_FOR_ALL_PHOTOS` is true in `apps/web/src/lib/site-media.ts` (`ProductImage.tsx`); set it to false to show each saree's own photos. It needs `NEXT_PUBLIC_MEDIA_URL`; without it each saree shows its own photo.
- **Photos on the Home banner:** `NEXT_PUBLIC_MEDIA_URL` (the public address of the media bucket, see `apps/web/.env.example`) points the banner at `home/banner-1.jpg` to `banner-3.jpg`; until it is set the newest saree photo is shown.
- **Footer and information pages:** every shop page ends in `components/SiteFooter.tsx` (a row of the ikat border, the wordmark with a one-line tagline and the support email, then Shop / Help / Legal link columns and a © line) instead of the old bare row of links. The information pages (`(legal)`: FAQs, About, Privacy Policy, Terms, Delete my data) use the wordmark header with a "Back to the shop" pill and the same footer (without the Shop column). Their pieces are in `components/legal/Legal.tsx`: a round icon tile and serif title with a "Last updated" chip, the intro in a card, section headings with a gold bar, woven-diamond bullets, numbered circles for the steps, and a contact card with an "Email us" pill. FAQs show each group with its own icon and each question as its own rounded card that opens with a burgundy edge; About opens with a burgundy hero card edged with the ikat border.
- **Not covered here:** the mobile "Download invoice" idea, and the website still has no pull-to-refresh (phones refresh the page).

### 12.1 Web Pages (the shop routes, plus the Coming Soon page)

| Route | Mobile Layout | Desktop Layout |
|-------|---------------|----------------|
| `/` (Home) | Sub-header + hero + horizontal scroll arrivals (the app's Home is the layout in 13.9) | Full-width hero + 4-col grid |
| `/shop` | Search + chips + 2-col grid | Search (max-w-xl) + filter chips + 5-col grid |
| `/shop/[slug]` | Stacked image → info + sticky bottom CTA, ratings and reviews below | 55/45 split (sticky image + thumbnails / info + inline CTA), ratings and reviews below (see 13.23) |
| `/cart` | Stacked items + price summary | 2-col (items / sticky price sidebar) |
| `/checkout/address` | Stacked address cards | 2-col grid cards + sticky summary sidebar |
| `/checkout/address/new` | Stacked form fields | Numbered sections + 4-col fields + live preview sidebar |
| `/checkout/review` | Stacked sections | Single column, centered |
| `/order-success` | Centered card layout | Same, max-w-md |
| `/orders` | Card list | Table layout with filter chips + column headers |
| `/orders/[id]` | Vertical timeline + stacked sections | Horizontal timeline + 2-col (content / sticky sidebar) |
| `/account` | App-like profile card + tiles + menu | Split-panel login; 2-col profile (sidebar / content grid) |
| `/coming-soon` | Logo, headline, intro, tag, Instagram, email; fits one phone screen | Same, centered (see "Website: Coming Soon page") |

### 12.2 Web-specific Components

- **Header** (`components/Header.tsx`): Sticky, brand + nav links (desktop), icons hidden on mobile (bottom nav handles it). Cart badge count. The dark-mode toggle (sun/moon icon) shows at every width; search, cart and account are desktop-only.
- **BottomNav** (`components/BottomNav.tsx`): 5 tabs matching mobile app, hidden on desktop (`lg:hidden`). Cart badge count.
- **CartProvider** (`lib/cart-context.tsx`): React context providing `itemCount` to Header and BottomNav. It reads the server cart (logged in) or the localStorage guest cart, and refreshes only when the cart changes (`notifyCartChanged()` in `lib/cart-events.ts`, also across tabs through the `storage` event), when the customer returns to the tab or window (`focus` / `visibilitychange`), and every 5 minutes while the tab is visible as a safety net. There is no polling timer. Scheduling lives in `lib/cart-refresh.ts`.
- **ThemeProvider** (`lib/theme-context.tsx`): React context providing `{ isDark, toggleTheme }`. Toggles the `dark` class on `<html>`, saves the choice in `localStorage` (`juhar_theme`) and updates the `theme-color` meta tag. See section 3a.
- **Viewport:** pinch-zoom is allowed (the viewport sets only `width=device-width, initial-scale=1`; earlier it disabled scaling). The browser theme colour is `#FAFAF7` in light mode and `#121212` in dark mode.

### 12.3 Cart Badge Count

Both web and mobile show a badge on the cart icon:
- **Web**: Burgundy circle badge on Header (desktop) and BottomNav (mobile). Via `useCartCount()` context.
- **Mobile**: Native `tabBarBadge` on Cart tab, fed by `TabNavigator`. It refreshes when the cart changes (`notifyCartChanged()` in `services/cartEvents.ts`), when the app returns to the foreground, and every 5 minutes while the app is in the foreground. There is no polling timer (scheduling in `services/cartRefresh.ts`).
- Badge hidden when count is 0, shows "99+" for counts over 99.

### 12.4 Guest Cart (Local Cart)

Users can browse and add items to cart without logging in:

| Step | Behaviour |
|------|-----------|
| Guest adds to bag | Stored in `AsyncStorage` (mobile) / `localStorage` (web) via `localCart.ts` |
| Guest views cart | Local cart rendered using `localCartToResponse()` |
| Guest updates qty / removes | Updates local storage directly |
| Guest taps "Proceed to Checkout" | Redirected to login screen |
| After login | `syncLocalCartToServer()` pushes all local items to server cart, clears local storage |

**Files:** `apps/mobile/src/services/localCart.ts`, `apps/web/src/lib/cart-context.tsx`

### 12.5 RefreshButton Component

Reusable refresh icon (`RefreshCw`) with spin animation on press. Used on Home, Shop, Cart, Orders, Profile headers. `useNativeDriver` disabled on web for transform compatibility.

**File:** `apps/mobile/src/components/RefreshButton.tsx`

---

### Website: missing pages and load failures (item 63)

- **Page not found** (`apps/web/src/app/not-found.tsx`, status 404): compass icon, "This page could not be found", "The link may be old or mistyped...", buttons **Continue shopping** (filled) and **Back to home** (outline). The header and bottom bar stay.
- **Something went wrong** (`app/error.tsx`): shown when a page crashes while being drawn; "Try again" re-draws it, "Back to home" leaves. `app/global-error.tsx` is the last resort when the page frame itself crashes (plain, self-styled, no header).
- **A saree that does not exist** (removed, or an old shared link): the saree page says "This saree is not available" with **Continue shopping**, instead of spinning forever.
- **Could not load** (`components/LoadFailed.tsx`, used on the saree page, an order's page, the order-placed page and Account): "You're offline" with **Try again** when the browser cannot reach the server, "Something went wrong" plus the API's message and Reference line for other failures. A customer who is signed in and loses the signal on the Account page is **no longer signed out**.
- All of them use `components/StatusPage.tsx` (icon in a soft circle, serif heading, text, buttons) and the theme colours, so they work in dark mode and at phone width.

### Website: Coming Soon page (pre-launch)

Shown at every website address while `COMING_SOON=true` (switch and go-live steps: runbook; design of the switch: LLD 7.4). No header, cart or bottom bar.

```
┌─────────────────────────────┐
│                             │
│      [ Juhar logo ]         │  ← crest + JUHAR + "A TRADITION WORTH WEARING"
│                             │     one picture, ≤ 360px wide (80% of a phone)
│  Something handwoven is     │  ← Noto Serif, headline-lg
│  on its way.                │
│                             │
│  Rooted in Western Odisha.  │  ← DM Sans 16/26, text-secondary, max-w-xl
│  Woven with tradition. ...  │
│                             │
│     ( COMING SOON )         │  ← pill: accent outline, uppercase, tracking-widest
│                             │
│  [ ◎ Follow our journey ]   │  ← btn-primary, opens Instagram in a new tab
│    ✉ hello@juhar.co.in      │  ← text link, mailto
│                             │
│  © Juhar. All rights        │  ← 12px, text-tertiary
└─────────────────────────────┘
```

- **Words:** headline "Something handwoven is on its way."; intro "Rooted in Western Odisha. Woven with tradition. Crafted for timeless elegance. Discover the beauty of authentic Sambalpuri handloom, coming soon to your doorstep." The intro is one string in `coming-soon/page.tsx` (`INTRO`) and is also the search description and the link-preview text, so edit it there. No "GI certified" or "fair-trade" claims on this page.
- **Light and dark:** two logo pictures (`public/brand/juhar-logo-light.webp` on white, `juhar-logo-dark.webp` on near-black `#140B09`), and the page takes the matching background so the picture merges into it (the usual surface tokens would show a box edge). It follows the saved theme (`juhar_theme`); there is no toggle and the device setting is not followed, like the rest of the site.
- **Icons and preview:** the tab icon, home-screen icon and `favicon.ico` are the logo's crest (the lettering is unreadable that small); link previews use `public/brand/og-juhar.jpg` (1200x630, the light logo centred on white).
- **Not built yet:** a "Notify me" box.

---

## 13. Screen-by-Screen Designs

### 13.1 Splash (Screen 1)

**Purpose:** Brand moment while app loads. Auto-transitions to Home (someone signed in) or Welcome (anyone not signed in, every launch).

```
┌─────────────────────────────┐
│                             │
│                             │
│     [ Juhar full logo ]     │  ← Emblem, JUHAR wordmark and
│   A TRADITION WORTH WEARING │     tagline, one picture
│       ━━━━━━━━━───          │  ← Thin loading bar, fills while the app opens
│                             │
│                             │
└─────────────────────────────┘
```

- Logo: the full Juhar logo (emblem, JUHAR wordmark and tagline) as one picture, about 82% of the screen width (at most 340px), centred slightly above the middle. The light and dark pictures are the same ones the website uses
- Background: white in light mode, `#140B09` in dark mode (the same colour as the picture's own background, so no edge shows)
- Loading bar: 132px wide, 3px tall, under the logo. Burgundy fill on a faint track (bronze in dark mode). It appears after the logo and fills over the 2.5 seconds before the app opens
- Duration: 2.5s
- Animation: the logo fades in and grows slightly (opacity 0→1, scale 0.96→1, 900ms ease-out)

---

### 13.2 Welcome / Onboarding (Screen 2)

**Purpose:** Everyone who is not signed in sees it each time the app opens (signed-in users go straight to Home). 3 swipeable pages. Skip always visible.

```
┌─────────────────────────────┐
│  JUHAR(wordmark)    Skip →  │  ← Gold-vine JUHAR wordmark left, Skip right
│                             │
│  ┌───────────────────────┐  │
│  │                       │  │
│  │      Photograph       │  │  ← Large rounded photo (radius 28)
│  │                       │  │
│  └───────────────────────┘  │
│                             │
│     Rooted in Tradition     │  ← Noto Serif, 28px
│                             │
│   Discover the timeless     │  ← DM Sans, 16px, centered
│   beauty of Sambalpuri...   │
│                             │
│         ━━ ○ ○              │  ← Active dot: a burgundy pill
│                             │
│  ┌─────────────────────────┐│
│  │       Next  →           ││  ← Full-width pill button;
│  └─────────────────────────┘│     page 3: "Start Exploring →"
│  ◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇◇  │  ← Faint ikat band along the bottom edge
└─────────────────────────────┘
```

**3 Pages:**

| Page | Photo | Headline | Subtext |
|------|-------|----------|---------|
| 1 | A weaver at a handloom | Rooted in Tradition | Discover the timeless beauty of Sambalpuri sarees, woven with generations of skill and heritage. |
| 2 | Folded Sambalpuri sarees | A World of Sambalpuri | Discover a wide collection of Sambalpuri sarees, from everyday elegance to timeless festive weaves. |
| 3 | A woman browsing on her phone at home | Tradition at Your Doorstep | Shop your favourite Sambalpuri sarees from the comfort of your home, delivered right to your doorstep. |

- Colours are the app's own (the headline in the main text colour, the button and active dot in primary burgundy); the dark theme uses the dark wordmark and the dark palette
- The photo takes the space left on the screen, at most 1.17 times its width, so a short phone gets a shorter photo and the button stays on screen
- The faint band of ikat diamonds along the bottom edge is drawn in the primary colour at 10% strength (14% in dark mode)
- The three photos come from the media bucket (Cloudflare R2): `welcome/slide-1.jpg`, `welcome/slide-2.jpg`, `welcome/slide-3.jpg`, read through the build setting `EXPO_PUBLIC_MEDIA_URL` (the bucket's public address). No photos are stored in the repository. Replacing a photo in the bucket changes the app without a new build. Until the setting is made, or if a photo cannot be loaded, a soft placeholder box is shown in its place, so the screen is never empty
- Swipe left/right or tap the dots to change page; the photos cross-fade
- Pages 1–2: "Next →" primary button; Page 3: "Start Exploring →" primary button
- "Skip →" top-right always visible → goes to Home
- After completion/skip: `hasOnboarded = true` in AsyncStorage, never shown again

---

### 13.3 No Internet (Screen 3)

**Purpose:** Shown when network unreachable.

```
┌─────────────────────────────┐
│                             │
│                             │
│         wifi-off            │  ← Lucide, 48px, #999999
│                             │
│     No internet connection  │  ← Noto Serif, 20px
│                             │
│     Check your connection   │  ← DM Sans, 14px, #6B6B6B
│     and try again.          │     Center-aligned
│                             │
│     ┌───────────────────┐   │
│     │      Retry        │   │  ← Secondary button (outline)
│     └───────────────────┘   │     160px width
│                             │
└─────────────────────────────┘
```

- Auto-detects network restore → dismisses automatically
- Retry: re-checks, brief spinner inside button
- No tab bar visible
- If mid-flow: overlays current screen

> **Implementation status (item 62):** built as one shared component, `LoadFailed` (`apps/mobile/src/components/LoadFailed.tsx`), shown **in place of a screen's content** when that screen's data could not be loaded, not as a separate full-app overlay. The tab bar stays. A phone that cannot reach the server (the API client's `NETWORK_ERROR`) sees the wifi-off icon, "You're offline", "We could not reach Juhar. Check your internet connection and try again." and a filled **Try again** button that shows a spinner while it retries; any other failure sees "Something went wrong", the API's message and its Reference line, with the same button. Used on **Home, Shop, a saree's page, Orders, an order's page, the Bag and Account**. Before this, an offline phone saw an empty Home, "No sarees found", "No orders yet" or "Your bag is empty", and **opening Account while offline signed the customer out**; now the login is kept and Account offers Try again. A saree or order the server says does not exist (404) still says "not found". The text of an error that did not come from the API is never shown. *Not built:* detecting that the signal came back and dismissing by itself (the customer taps Try again), and the full-app overlay for mid-flow (checkout keeps showing its own error under the button).

---

### 13.4 App Update Required (Screen 4)

**Purpose:** Force-update gate. Non-dismissable.

```
┌─────────────────────────────┐
│                             │
│                             │
│         download            │  ← Lucide, 48px, #999999
│                             │
│       Update available      │  ← Noto Serif, 20px
│                             │
│    A newer version of       │  ← DM Sans, 14px, #6B6B6B
│    Juhar is available.     │     Center-aligned
│    Please update to         │
│    continue.                │
│                             │
│  ┌─────────────────────────┐│
│  │    Update Now            ││  ← Primary button, full-width
│  └─────────────────────────┘│     Opens Play Store / App Store
└─────────────────────────────┘
```

- Non-dismissable: no back, no skip, no tab bar
- On app resume: re-checks version → dismisses if updated
- No hardware back (Android)

---

### 13.5 Maintenance (Screen 5)

**Purpose:** API down for maintenance. Informational only.

```
┌─────────────────────────────┐
│                             │
│                             │
│         wrench              │  ← Lucide, 48px, #999999
│                             │
│      We'll be back soon     │  ← Noto Serif, 20px
│                             │
│    We're making some        │  ← DM Sans, 14px, #6B6B6B
│    improvements. Please     │     Center-aligned
│    check back in a while.   │
│                             │
└─────────────────────────────┘
```

- No action button — nothing user can do
- Auto-polls API health every 30s → auto-transitions to Home when healthy
- No tab bar, no back button

---

### FAQs and About (website, linked from the app)

Two more public pages in the same plain frame as the legal pages (`app/(legal)`): `/faq` and `/about`. Like the legal pages they open even while `COMING_SOON=true` (`ALWAYS_OPEN` in `middleware.ts`), because the mobile app's Account screen links to them. They are also linked in the footer of the legal pages and of the shop (`LEGAL_PAGES` in `lib/legal.ts`).

- **FAQs** (`lib/faq.ts`): 21 questions in five groups (Ordering and payment, Delivery, Our sarees, Cancelling, returns and refunds, Your account), each a native expand/collapse row (no script needed) and also published as schema.org `FAQPage` data for search engines. The answers repeat what the Terms of Service say (7-day returns, 5 to 7 business days, 48 hours to report damage, refunds in 5 to 7 working days), and the return window comes from `LEGAL.returnDays`. **The delivery charge is never typed in:** it is read from the API's shipping rule (`GET /api/v1/config/shipping`) and the page is rebuilt every 10 minutes; if the rule cannot be read the answer says the charge is shown in the cart. Change an answer here and in the Terms together.
- **About**: who Juhar is (handwoven Sambalpuri sarees from Western Odisha; "Juhar" is the greeting of the region), what a Sambalpuri ikat saree is (bandha, tied and dyed threads), how sarees are described (honest handloom / powerloom label, fabric, length, blouse piece), how ordering works, and a short privacy promise. No claims about certifications, fair trade or numbers of weavers: add real facts (the weavers, the story) in `about/page.tsx` when the owners have them.

### Legal pages (website, linked from the app)

Three public pages on the website, outside the shop frame (own plain header and footer, `apps/web/src/app/(legal)`): **/privacy** (Privacy Policy, written for the Digital Personal Data Protection Act 2023 and the IT Act), **/terms** (Terms of Service: orders, prices, payment, delivery, cancellation, 7-day returns and refunds, reviews, liability, governing law) and **/data-deletion** (how to ask for the account and data to be deleted by email, what is deleted, what the law makes us keep, how long it takes). They state only what the product really does (mobile-number OTP login, addresses, orders, payments through a gateway, no ad trackers or analytics). The facts they quote (business name, address, Grievance Officer, return window, response time) are in `apps/web/src/lib/legal.ts`; empty details are not printed. The "coming soon" gate lets these three pages through (`middleware.ts`), so Meta and anyone else can always open them. Links: the foot of every shop page, the login screen's "Terms & Conditions" / "Privacy Policy", and the app's Account menu ("Terms of Service", "Privacy Policy", "Delete my account & data"). The app opens them in the phone's browser using `EXPO_PUBLIC_WEB_URL` (default https://juhar.co.in). **Deleting an account is a manual request by email for now; there is no in-app delete button.** The text is a sensible draft, not legal advice: have a lawyer read it before launch.

### 13.6 Login — Phone (Screen 6)

> **Mobile app, redesigned to the mockup (log-in, code and name screens share one frame, `AuthScreen`):** a burgundy back arrow on the left, the centred wordmark, and the light/dark switch on the right (kept so a logged-out customer can still change theme); the content is centred and scrolls when the keyboard leaves too little room; a faint ikat border runs along the bottom (hidden on screens shorter than 720px). **Phone screen:** a drawn picture (a phone showing a person and a password box, leaning against a folded ikat saree with tassels, gold sparkles, on the two-ring peach backdrop; `LoginArt`), the serif heading "Welcome to JUHAR", "Enter your mobile number to log in or create an account.", the label "Mobile Number", a bordered rounded field with "+91", a divider and "Enter 10-digit mobile number", a full-width pill "Get OTP →" (40% opacity until 10 digits), and "By continuing, you agree to our Terms & Conditions and Privacy Policy." The two names are underlined and open the website's Terms of Service and Privacy Policy pages (see "Legal pages" below). **Code screen:** serif heading "Verify your number", "OTP sent to +91 …", the label "OTP Code", one centred field (not six boxes), a "Verify →" pill, then "Resend code" and "Change number". **Name screen (shown once, right after a new customer verifies):** a drawn picture of a woman greeting with folded hands (namaste) in an ikat saree, gold earrings and bangles and sparkles, on the same two-ring peach backdrop (`NamasteArt`); the serif heading "What should we call you?", "Let's personalise your JUHAR experience.", the label "Your Name", a bordered field with a person icon and "Enter your name", a full-width pill "Continue →" (disabled until 2 characters), and an underlined burgundy "Skip for now" (the back arrow also skips). The same screen is used by Edit Profile. The sketches below are the older design.

**Purpose:** Phone number input for OTP auth. Appears on protected actions.

```
┌─────────────────────────────┐
│  ←                          │
│                             │
│    Log in to Juhar         │  ← Noto Serif, 24px
│                             │
│    Enter your phone number  │  ← DM Sans, 14px, #6B6B6B
│    to continue.             │
│                             │
│    PHONE NUMBER             │  ← Label, 12px, #6B6B6B
│    ┌──────┬────────────────┐│
│    │ +91  │ 98765 43210    ││  ← 48px, numeric keyboard
│    └──────┴────────────────┘│     +91 fixed, non-editable
│                             │
│  ┌─────────────────────────┐│
│  │      Send OTP           ││  ← Disabled until 10 valid digits
│  └─────────────────────────┘│
└─────────────────────────────┘
```

- Validates: exactly 10 digits, starts with 6–9
- Button disabled (40% opacity) until valid
- Error: inline below input, 12px `#C44A4A`
- Input focus: border `#EEEEEE` → `#8B3A4A`
- Numeric keyboard auto-opens

---

### 13.7 Login — OTP Verify (Screen 7)

**Purpose:** 6-digit OTP input. Auto-submits on completion.

```
┌─────────────────────────────┐
│  ←                          │
│                             │
│    Verify your number       │  ← Noto Serif, 24px
│                             │
│    OTP sent to              │  ← DM Sans, 14px, #6B6B6B
│    +91 98765 43210          │  ← DM Sans, 14px bold, #1A1A1A
│                             │
│    ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐
│    │ 1 │ │ 2 │ │ 3 │ │ 4 │ │ 5 │ │ 6 │  ← 48×48px, 8px gap
│    └───┘ └───┘ └───┘ └───┘ └───┘ └───┘
│                             │
│    Resend code in 28s       │  ← 14px, #999999 (a link once the wait is over)
│    Change number            │  ← Ghost, 14px, #8B3A4A
│                             │
└─────────────────────────────┘
```

- Auto-advance on digit entry, backspace moves back
- Auto-submit on 6th digit (no button)
- Error: shake animation, clear all, refocus first, "Invalid OTP" 12px `#C44A4A`
- Resend timer: 30s countdown ("Resend code in 28s", grey, not tappable) → "Resend code", a tappable ghost link `#8B3A4A`. **Implemented on the website and in the app** (`apps/web/src/lib/resend.ts`, `apps/mobile/src/services/resend.ts`): the 30 seconds start when the code was requested and match the API's own wait (`AUTH.OTP_RESEND_SECONDS`), so a tap never runs into "please wait". Tapping asks for a new code for the same number, clears the half-typed code, shows "New code sent." and starts the wait again. If the API refuses (for example "Too many attempts", 3 codes per number per 10 minutes) the reason is shown with its Reference line and the link stays available. "Change number" goes back to the phone screen.
- Success → Home (existing) or Name Capture (new user)
- Box border: `#EEEEEE`, focus: `#8B3A4A`

---

### 13.8 Name Capture (Screen 8)

**Purpose:** First-time users only. Collect name after OTP. Shown once. *(The current design is described in the "Mobile app, redesigned to the mockup" note above; the sketch below is the older layout.)*

```
┌─────────────────────────────┐
│                             │
│                             │
│    Welcome to Juhar        │  ← Noto Serif, 24px
│                             │
│    What should we call you? │  ← DM Sans, 14px, #6B6B6B
│                             │
│    YOUR NAME                │  ← Label, 12px
│    ┌───────────────────────┐│
│    │ e.g. Priya            ││  ← Placeholder #999999
│    └───────────────────────┘│
│                             │
│  ┌─────────────────────────┐│
│  │      Continue           ││  ← Disabled until ≥ 2 chars
│  └─────────────────────────┘│
│    Skip →                   │  ← Ghost, center, #8B3A4A
└─────────────────────────────┘
```

- No back arrow (can't skip auth mid-flow)
- "Skip" saves user with no name (editable from Profile later)
- On continue: `PATCH /me` → navigate to Home

---

### 13.9 Home (Screen 9)

**Purpose:** Main landing. Search, a banner, collections and new arrivals.

```
┌─────────────────────────────┐
│ JUHAR(wordmark)          ♡  │  ← Wordmark left; heart = wishlist
│ ┌─────────────────────────┐ │
│ │ 🔍 Search sarees, ...   │ │  ← Pill search bar; tap opens Shop with
│ └─────────────────────────┘ │     the search box ready to type in
│ ┌─────────────────────────┐ │
│ │ ROOTED IN TRADITION     │ │  ← Banner, 190px tall, swipe sideways
│ │ ─                 [photo]│ │     Burgundy panel fading into a photo
│ │ Discover the      [photo]│ │
│ │ Beauty of         [photo]│ │
│ │ Sambalpuri        [photo]│ │
│ │ (Explore Collection →)  │ │  ← Outlined button
│ └─────────────────────────┘ │
│           ━━ ○ ○            │  ← Banner dots
│                             │
│ Shop by Collection View all→│  ← Noto Serif, 22px + link
│ ┌──────────┐ ┌──────────┐   │
│ │  photo   │ │  photo   │   │  ← 2×2 grid, 12px gap; photo on top,
│ │ Everyday │ │Signature │   │     name in a card strip below
│ └──────────┘ └──────────┘   │     Tap → Shop on that collection
│ ┌──────────┐ ┌──────────┐   │
│ │ Heritage │ │Celebrat. │   │
│ └──────────┘ └──────────┘   │
│                             │
│ New Arrivals       View all→│
│ ┌──────────┐ ┌──────────┐ ┌─  │  ← one row that slides sideways, 6 sarees, 4:3 photo,
│ │ img    ♡ │ │ img    ♡ │   │     heart on the photo
│ │ Name     │ │ Name     │   │
│ │ ₹2,200   │ │ ₹5,200   │   │
│ └──────────┘ └──────────┘   │
└─────────────────────────────┘
        (floating tab bar)
```

- **Header:** the JUHAR wordmark (light and dark versions) and a heart that opens the wishlist (the sign-in prompt if the customer is not signed in). The old "WESTERN ODISHA" label and refresh button are gone (pull down to refresh).
- **Search bar:** a pill-shaped button, not a text box: tapping it opens the Shop tab with the cursor in its search box.
- **Banner:** three slides, swiped sideways with dots below; each slide has a small gold eyebrow line, a Noto Serif headline, an outlined button and a photo on the right; tapping anywhere on it opens the Shop. Slide 1: "ROOTED IN TRADITION / Discover the Beauty of Sambalpuri / Explore Collection"; slides 2 and 3 are first drafts ("NEW ARRIVALS / Fresh from the Loom / See What’s New" and "HANDWOVEN IN ODISHA / Every Saree Tells a Story / Shop Sarees"). The photos come from the media bucket as `home/banner-1.jpg`, `home/banner-2.jpg`, `home/banner-3.jpg` (build setting `EXPO_PUBLIC_MEDIA_URL`); until then, or if one cannot be loaded, the banner shows its burgundy panel with the text and a soft placeholder box where the photo goes. Colours are the app's own (burgundy panel, bronze accents).
- **Shop by Collection:** each tile shows the photo of its category's newest published saree (`coverImage` on `GET /categories`; a category's own `imageUrl` wins when set), with the category name in a card strip below it. While there is no photo the box keeps its soft placeholder colour.
- **New Arrivals:** the newest 6 sarees in one row that slides sideways (about two and a bit cards fit, so the next one peeks in from the right edge, and the row snaps card by card; cards are 44% of the page width, at most 220px), each card with the saree's photo (4:3), a heart that saves the whole saree (filled when any colour of it is saved), its name, price (with the struck-through old price when there is one) and, when 3 or fewer are left, a low-stock line.
- Pull-to-refresh with branded spinner
- Shimmer skeleton on first load
- No trust badges, no authenticity section, no footer strip

---

### 13.10 Explore / Shop (Screen 10)

**Purpose:** Full catalog. Category filter, sort, 2-column grid.

```
┌─────────────────────────────┐
│  JUHAR~~                  ♡ │  ← wordmark + wishlist heart (same as Home); no "Shop" title,
│                             │     the tab bar already says it (screen readers still hear "Shop")
│  ╭─────────────────────────╮│
│  │ 🔍 Search sarees, ...   ││  ← pill search box (types in place)
│  ╰─────────────────────────╯│
│  (All) (Everyday) (Signat.. │  ← outlined pill chips, sliding sideways
│                             │     Active: primary fill, white text
│  236 Sarees  (⚟ Filter)(Sort: Newest ⌄)│
│  ┌──────────┐ ┌──────────┐ │  ← 2-column, 12px gap
│  │ img 4:3 ♡│ │ img 4:3 ♡│ │     Bordered card, photo to the edges
│  ├──────────┤ ├──────────┤ │     Name, fabric, price (bold)
│  │Name      │ │Name      │ │     Cursor pagination
│  │Pure Silk │ │Pure Cotton│ │
│  │₹2,200    │ │₹2,800    │ │
│  └──────────┘ └──────────┘ │
└─────────────────────────────┘
```

- The "Filter" and "Sort" buttons are outlined pills on the right of the count (the Filter pill shows a count badge when filters are on). On a very narrow screen they drop under the count. The Sort pill reads "Sort: Newest", or the price order ("Price: low to high") when that is chosen.
- A card shows only the photo, the heart, the name, the fabric, the price (with the struck-through old price when there is one) and, when 3 or fewer are left, a low-stock line. The "Ready to ship" line and the origin badge are no longer shown.

**Sort bottom sheet:**

| Option | Default |
|--------|---------|
| Newest first | ● (default) |
| Price: Low to High | ○ |
| Price: High to Low | ○ |
| Popular | ○ |

- Radio list, 48px rows, `#8B3A4A` active dot
- Drag handle, backdrop dim, 16px top radius

> **Implementation status:** the sort control is a small pill under the category chips (mobile: tap it for a three-row menu with a check on the active row; web: a select). It offers the three sorts the API supports (Newest, Price: low to high, Price: high to low); "Popular" is not built. The sort covers the whole catalog and works together with the category chip. The count is the real total ("58 sarees"), not the number loaded. Instead of shimmer or infinite scroll, 20 sarees load first and an outlined "Load more sarees" button adds the next 20; below it a line says "Showing 20 of 58 sarees" (then "All 58 sarees shown"). Changing the sort, category or search starts again from the first page. The web search waits for a short pause in typing before asking the API.
>
> **Search and filters (step 47):** the search box on both apps searches the shop in place (not a separate Search screen): it waits 300 ms after typing, needs 2 letters, and has a ✕ that clears it. When nothing matches it says `No results for "…"` with a "Browse all" button that clears the search, the filters and the category. The Filter pill next to the count shows a badge with the number of filters on. Mobile: it opens a tall rounded bottom sheet ("Filters" with a "Clear all" link and a ✕, a drag handle on top) with five sections divided by thin lines: **Fabric** and **Weave** as checkbox lists (tick as many as you like: a saree matching any ticked one is shown), **Colour** as round swatches with the colour's name under them (six per row; tap several; the chosen ones get a ring and a tick; a colour name we have no swatch for shows a "⋯" circle), **Price Range** as a two-thumb slider whose ends come from the catalog (the top end reads "₹15,500+" and means no upper limit; the bottom end means no lower limit), and **Availability** with an "In stock only" checkbox (a chosen colour has to be the one that is in stock). At the bottom: an outlined "Clear all" and a filled "Show 56 Sarees" button, whose number updates as choices are made (it counts with the category and search already in use) and which reads "No sarees match" and is disabled at zero. Every chosen fabric, weave and colour, the price range and "In stock" show as removable chips under the category chips, and the Filter pill's badge counts them. Web: it opens a panel under the search box with three dropdowns and two price boxes that apply after a short pause. The lists are read from the catalog (`GET /products/filters`), and the filters that are on show as removable chips under the category chips. On the web a price range whose lowest is above its highest shows a message and is not applied.

> **Search suggestions (mobile):** as soon as 2 letters are typed (after the 300 ms pause), the chips, count and list give way to a "Search Suggestions" list: up to 5 matching sarees, each with its photo (rounded, landscape), name (one line), fabric | weave, a bold price and a ›. Tapping a row opens that saree. Below the list an outlined "View all results →" button puts the keyboard away and shows the full results for the search (with the chips, count, Filter and Sort). While the box is in use its border turns primary and a grey ✕ clears it. No match shows "No results for "…"". **The keyboard can always be put away:** dragging the list, tapping an empty part of the screen, the keyboard's Search key (which also shows the full results) or, on iPhone, a "Done" bar above the keyboard. Putting the keyboard away leaves the suggestions on screen; they close with "View all results", the Search key, the ✕ or by opening a saree. The floating tab bar hides while a keyboard is open.

**Empty state ("No matching sarees found"):** shown when nothing matches, both while typing (it replaces the suggestions list) and in the results list. A soft patch with a magnifier and a few faint ikat motifs, then the serif heading "No matching sarees found", the line "Try a different search or explore our collections.", a filled pill button "Browse All Sarees →" (clears the search, the filters and the category), then an "Explore Collections" divider heading and the collections as a 2-column grid of outlined tiles, each with a small woven-diamond motif (four designs, drawn in code) and the collection's name; tapping one clears the search and filters and shows that collection. A failed load still shows the plain "Could not load sarees" message instead.

---

### 13.11 Product Detail (Screen 11)

**Purpose:** Full product view. Most important customer screen. (Redesigned to the mobile mockup: our colours and fonts, the mockup's layout.)

```
┌─────────────────────────────┐
│  ←      J U H A R     ♡   ↗ │  ← Back, wordmark, Wishlist, Share (plain icons, no circles)
│ ┌─────────────────────────┐ │
│ │      Product photo      │ │  ← Rounded, 16:11, swipeable
│ │                     ⤢   │ │     ⤢ opens the photos full screen
│ └─────────────────────────┘ │
│          ━━ ○ ○ ○ ○         │  ← Pill dots (current one is long)
│ [▣] [▣] [▣] [▣] [▣]         │  ← Thumbnails, current outlined, scrolls when more than 5
│                             │
│  Pasapalli Sambalpuri       │  ← Noto Serif Medium, 26px
│  Cotton Saree               │
│  Cotton  |  Pasapalli       │  ← fabric | weave
│  ₹2,800  ₹3,200  [12% OFF]  │  ← bold price, struck MRP, discount pill
│  Inclusive of all taxes     │
│  Only 3 left                │  ← only when stock is 1 to 3
│ │ ┌─────────────────────────┐ │
│ │ (♡)    (✦)    (🛡)   (↺) │ │  ← four promises: icons in tinted circles, labels under
│ │Handloom Fabric Authentic Easy │ │     (hand-heart, leaf or sparkles by fabric, shield-check, return arrow)
│ └─────────────────────────┘ │
│  Colour: Black & Red        │  ← only when there is more than one colour
│  [photo] [photo] [photo]    │     each colour shows its own photo; chosen one outlined
│ ┌─────────────────────────┐ │
│ │ 📍 Check Delivery       │ │  ← bordered card
│ │ [Enter 6-digit PIN] [Check]│ │
│ │ ✓ Delivery in 5–7 days  │ │
│ └─────────────────────────┘ │
│  Description              ⌄ │  ← four folding rows (closed to begin with),
│  Product Details          ⌄ │     serif titles, hairline dividers; a row with
│  Care Instructions        ⌄ │     nothing to show is left out
│  Shipping & Returns       ⌄ │
│  Reviews & Ratings        › │  ← ★★★★☆ 4.0 · 13 reviews, or "No reviews yet — be the first!"
│  You May Also Like  View All →│ ← Horizontal row of cards: photo, heart, name, fabric | weave, price
├─────────────────────────────┤
│ [🛒 Add to Cart] [ Buy Now ]│  ← Sticky bar (above the tab bar): outlined + filled
├─────────────────────────────┤
│ Home  Shop  Cart Orders Acc │
└─────────────────────────────┘
```

- **Buy Now** adds the saree to the cart (unless it is already there) and opens the Cart, where the customer proceeds to checkout. It does not skip the cart. Out of stock: both buttons are disabled and Buy Now reads "Out of Stock". After Add to Cart the left button turns into "Go to Cart".
- **Full screen photos:** the ⤢ button opens a black viewer on the photo being shown; swipe between photos, "3 / 5" counter, ✕ closes.
- **Thumbnails:** use the small copy of each photo; tapping one moves the big photo; swiping the big photo moves the outline (the strip scrolls to keep it in view).
- **Colour:** picking a colour whose photos exist jumps the gallery to that colour's first photo. The swatches are the colour's own photo (a colour fill when it has no photo). Screen readers hear "Colour <name>".
- **"You May Also Like"** shows the newest other sarees (not a computed "similar" list); "View All" opens Shop. The heart on a card saves/unsaves it.
- Wording on this screen says "Cart".

**Header icons:**

| Icon | Position | Size | Default | Active |
|------|----------|------|---------|--------|
| Back `←` | Left | 24px | `#1A1A1A` | — |
| Heart `♡` | Right #1 | 24px | `#1A1A1A` outlined | `#C44A4A` filled |
| Share `↗` | Right #2 | 24px | `#1A1A1A` | — |

- Wishlist: requires login, scale animation (0.8→1.2→1.0, 200ms)
- Share: no login required. **App:** the phone's share sheet (WhatsApp, Messages, ...) with the link `https://juhar.co.in/shop/<saree>` and nothing else (no title, no line of text, and the link only once, so "Copy" in the sheet pastes just an address) (the website address is the build setting `EXPO_PUBLIC_WEB_URL`; the public address when unset); where there is no share sheet (the browser preview) the link is copied and "Link copied" is shown. **Website:** on a phone (a finger is the main pointer) the browser's share sheet gets only the link (no title); on a computer, even one whose browser has a share sheet, the link alone (this site's own address plus the saree page, one line) is copied and "Link copied" shows for a moment, so it can be pasted straight into an address bar. Closing the share sheet shows nothing. Both layouts of the website's product page have the button.
- **Mobile, redesigned to the mockup:** the Check Delivery card has a soft peach tint (no border) and a pin icon; the PIN box has a "Check" text button inside it on the right (faded until 6 digits). Once a PIN is answered the button becomes "Change" (it clears the answer and puts the cursor back in the box) and the PIN is shown in bold. A served PIN shows a green check with "Delivery available", a calendar line "Estimated delivery: **22 – 24 Dec**" (the API's days, counted as business days Monday to Friday from today, `services/deliveryDates.ts`; holidays are not known, hence "Estimated") and, when offered, a rupee line "Cash on Delivery available". Below it, **Description, Product Details, Care Instructions, Shipping & Returns and Reviews & Ratings are rows of one rounded card**, each with a burgundy line icon (document, layers, crown, truck, star), a sans-serif title and a chevron; an open row's text lines up under its title.
- PIN check: 6-digit, numeric. Check asks the API (`GET /delivery/check`): a served PIN shows "Delivery in 5–7 days" (on the website) and "Cash on delivery available"; a PIN with no real postal zone shows "That does not look like a valid PIN code" and an army post office PIN shows "We cannot deliver to …" (red, no delivery promise); a network failure shows the usual error with its Reference. Typing again clears the answer. The pilot delivers all over India. The same rule is applied when an address is saved and at checkout.
- Reviews & Ratings row (app): tap opens the Reviews screen (13.23). The stars and count are read again every time the product page comes back into view, so a review just written shows without reopening the saree. On the website the reviews are on the page itself, below the details (13.23).
- Variant change updates price/stock/images
- Add to Cart: a green pill at the top over the photo (a white circle with a green check, "Added to your cart", a cross to close it) fades in, stays about 3 seconds and fades out, and the button turns into "Go to Cart" (same outlined burgundy style as Add to Cart; it opens the Cart). On very narrow phones (under 360px) the pill is wider so it stays on one line.
- Shimmer skeleton on load

---

### 13.12 Cart / My Bag (Screen 12)

**Purpose:** View bag, adjust quantities, checkout.

> **Coupons are not in the pilot.** The bag used to show a coupon box that accepted any text and showed a made-up −₹100; the server prices the order and has no coupons, so the customer saw a different total at checkout. The box and the coupon lines are removed (the sketch below still shows them as the future design). Bring them back only together with a real coupon system on the API (validation, usage limits, the discount in the order total).

```
┌─────────────────────────────┐
│  ←    My Bag (3)            │
│                             │
│  ┌─────────────────────────┐│
│  │ ┌─────┐                 ││  ← Tap image/name → Product Detail
│  │ │ img │ Pasapali Silk   ││     Image: 80×106px (3:4)
│  │ │ 3:4 │ Red             ││
│  │ │     │ ₹3,500  ₹4,500 ││  ← Price + MRP strikethrough
│  │ └─────┘                 ││
│  │  📦 Delivery by 22 Nov  ││  ← Estimated delivery per item
│  │       ┌───┬───┬───┐     ││
│  │       │ − │ 1 │ + │     ││  ← Qty stepper, 32px height
│  │       └───┴───┴───┘     ││
│  │  ♡ Wishlist        🗑   ││  ← Move to wishlist / Remove
│  └─────────────────────────┘│
│                             │
│  ┌─────────────────────────┐│  ← Out of stock item:
│  │ ┌─────┐                 ││     50% opacity, no stepper
│  │ │ img │ Bandha Silk     ││     Red "Out of stock" text
│  │ │     │ ✕ Out of stock   ││
│  │  ♡ Wishlist        🗑   ││
│  └─────────────────────────┘│
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│  ┌──────────────────┐ Apply │  ← Coupon code input
│  │ Enter coupon code│  →    │     Uppercase, max 20 chars
│  └──────────────────┘       │     Success: green pill + savings
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │     Error: 12px #C44A4A below
│  Price Details              │
│  Subtotal (2 items)  ₹6,300│  ← OOS items excluded
│  Coupon (FIRST100)    −₹100│  ← Green, only if applied
│  Shipping              ₹99 │  ← or "FREE" in #3D8B63
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│  Total              ₹6,199 │  ← 16px bold
│  Free shipping on ₹5,000+  │  ← 12px #3D8B63, if sub < the free-above amount (amounts come from GET /api/v1/config/shipping, not typed in)
├─────────────────────────────┤
│ ┌─────────────────────────┐ │  ← Sticky bar, subtle shadow
│ │   Proceed to Checkout   │ │     Blocked if OOS items remain
│ └─────────────────────────┘ │
├─────────────────────────────┤
│ Home  Shop  Cart Orders Acc │
└─────────────────────────────┘
```

**Empty state (redesigned to the mockup):** the wordmark centred at the top with a wishlist heart on the right, a left-aligned serif "Cart" title, then centred: a drawn picture (a shopping cart holding a stack of three folded sarees (burgundy, gold, deep burgundy, with small woven diamonds), a pallu with gold borders, diamonds and tassels hanging over its edge, gold sparkles, a ground shadow, on a soft two-ring peach backdrop; `EmptyCartArt`, drawn in code so it follows light and dark), the serif heading "Your cart is empty", "Explore our collections and find a saree you'll love.", and a full-width filled pill button "Start Shopping →" that opens Shop. A faint row of woven-diamond motifs runs along the bottom above the tab bar (left out on screens shorter than 720px, where it would cross the button). Titles use the normal text colour, not burgundy. The tab bar's Cart icon is now a shopping cart (it was a bag).

**With items (redesigned to the mockup, `CartScreen`; the sketch above is the older layout):** the same top bar (centred wordmark, wishlist heart on the right, no back arrow) and a left-aligned serif "Cart (n)" title (it used to say "My Bag"). **Free-shipping card:** a tinted card with a truck icon and "Add **₹X** more to unlock free shipping." (amount in bold; "Free shipping unlocked!" once met), a burgundy progress bar, and below it "₹subtotal / ₹threshold" on the left and "Free Shipping at ₹threshold" on the right; the amounts come from the API shipping rule, and the card is left out if the rule cannot be read. **Item card:** photo on the left, serif title (up to two lines) with a burgundy bin on the right, "Colour: …", the price in bold with the struck-through MRP, a calendar line "Estimated delivery: 22 – 24 Dec" (5 to 7 business days from today, `DEFAULT_DELIVERY_DAYS` in `services/deliveryDates.ts`, the same range the PIN check gives), then a bordered − / quantity / + stepper and a "Move to Wishlist" link (saves the colour on the wishlist, then takes it out of the bag; if it cannot be saved it stays in the bag). **Price Details card:** serif heading, "Subtotal (n items)", "Shipping" with an ⓘ that opens a one-line explanation of the free-delivery rule, then a divider and "Total Payable" ("Inclusive of all taxes") with the amount in bold. A light-green note "You're saving ₹X on this order." shows only when there is a saving. **Checkout:** a full-width burgundy pill "Proceed to Checkout · ₹total →" at the end of the list (no longer a sticky bar), followed by the faint ikat border above the tab bar. Logged out it opens Account to sign in; logged in it opens Select Address. Titles and amounts use the normal text colour, not burgundy. Failure to load still shows the retry screen, and the pull-to-refresh and guest bag are unchanged. The refresh button that used to sit in the header is gone (pull down to refresh).

**Item actions:**
- ♡ Wishlist: Lucide `heart` + text, 13px, `#999999` — moves item to wishlist
- 🗑 Remove: Lucide `trash-2`, 18px, `#999999` — slide-out-left animation (250ms)
- Qty stepper: minus disabled at 1, plus disabled at available stock
- Qty change: number fade + scale animation (150ms)

**Coupon states (future design; not built, see the note at the top):**
- Input: uppercase forced, "Apply" ghost disabled until ≥ 3 chars
- Applied: input replaced by `#E8F5E9` pill with code + ✕ remove + savings text
- Only 1 coupon at a time
- Needs a coupon backend first; there is none yet

---

### 13.13 Checkout — Select Address (Screen 13)

**Purpose:** Pick delivery address from saved list, or add new.

```
┌─────────────────────────────┐
│  ←    Delivery Address      │
│                             │
│  ┌─────────────────────────┐│
│  │ ● Home (Default)        ││  ← Radio selected, #8B3A4A
│  │   Priya Mohanty         ││     Default badge: #E8F5E9, #2E7D32
│  │   123, Budha Raja Road  ││     Address: 14px, #6B6B6B
│  │   Sambalpur, Odisha     ││
│  │   768001                ││
│  │   +91 98765 43210       ││
│  └─────────────────────────┘│
│                             │
│  ┌─────────────────────────┐│
│  │ ○ Office                ││  ← Radio unselected
│  │   ...                   ││
│  └─────────────────────────┘│
│                             │
│  ┌─────────────────────────┐│
│  │  + Add New Address      ││  ← Secondary button → Add Address
│  └─────────────────────────┘│
│                             │
├─────────────────────────────┤
│ ┌─────────────────────────┐ │
│ │   Deliver Here           │ │  ← Primary button → Order Review
│ └─────────────────────────┘ │     Disabled until address selected
├─────────────────────────────┤
```

- Default address auto-selected on load
- Address cards: hairline border, 12px radius, white bg
- No tab bar (checkout flow)

**Redesigned to the mockup (`AddAddressScreen`; the sketch above is the older layout):**
- **Header:** opened from checkout it shows the checkout header with step 1 "Address" highlighted (`CheckoutHeader`, see 13.13); opened from Account → My Addresses it shows only the back arrow and the wordmark (no steps). The tab bar still shows.
- **Title:** a serif "Add New Address" (or "Edit Address") with "Enter your delivery details." (or "Update your delivery details.") under it. Section headings are serif in the normal text colour: **Contact Details**, **Address Details**, **Save Address As**, with a hairline between the sections.
- **Fields:** a bold label above a bordered rounded box with a line icon inside. Required fields carry a burgundy asterisk and optional ones say "(optional)". Order: Full Name, Mobile Number (+91 then the number), PIN Code, Address Line 1, Address Line 2, Landmark, City / Town / Village and District side by side, State. The old "Handcrafted weaves are shipped…" banner is gone.
- **PIN code:** as soon as six digits are in, the app asks the delivery check (`GET /api/v1/delivery/check`) and shows a green "Delivery available" pill beside the field, or a red "Not delivered here yet" pill. The mockup's "Location found" and "Change" are **not** built: there is no PIN-to-town lookup in the app, so the town and district are still typed in. Saving is not blocked by the PIN answer; if the check cannot be reached nothing is shown. (On phones narrower than 360px the pill sits under the field.)
- **State:** a drop-down field that opens a bottom list of the states and union territories of India (`services/indianStates.ts`, Odisha is the default); an older address whose state is spelled another way keeps its own entry in the list.
- **Save Address As:** three bordered cards (Home, Office, Other) each with an icon and a radio on the right; the chosen one has a burgundy border and a light burgundy tint (the icons are left out below 360px so the names fit).
- **"Set as default address"** is a checkbox; on the current default address it reads "This is your default address…" as before.
- **Save:** a full-width burgundy pill "Save Address" ("Save Changes" when editing) at the end of the form (no longer a sticky bar; it stays dimmed until the required fields are valid, and the "Still needed to save: …" line shows above it), then the faint ikat border. Validation rules are unchanged.

**Redesigned to the mockup (`SelectAddressScreen`, `CheckoutHeader`; the sketch above is the older layout):**
- **Checkout header (`components/CheckoutHeader.tsx`):** a burgundy back arrow on the left, the centred wordmark, and under it the two-step progress "Address" and "Review & Payment" (the second mockup merged review and payment, because payment is chosen on the Order Review screen and there is no separate payment screen): two circles joined by a line, the current step filled in burgundy with its label in burgundy, steps already passed show a tick, steps to come are outlined and grey. It replaces the navigation header on Select Address and Add Address (step 1) and on Order Review (step 2, `TabNavigator`). The back arrow goes one screen back.
- **Title:** a centred serif "Delivery Address" (normal text colour, not burgundy) with "Choose where you'd like your order delivered." under it. This replaces "Saved Addresses / N PLACES".
- **No saved addresses:** the same drawn house picture as the empty Saved Addresses screen (`EmptyAddressesArt`), the serif heading "No saved addresses yet", "Add a delivery address to continue with your order." and a full-width filled pill "+ Add New Address" (opens Add Address). A faint ikat border runs along the bottom above the tab bar (left out on screens shorter than 720px). The screen scrolls on a short phone.
- **With addresses (redesigned to the second mockup):** a peach pill "N saved address(es)", then a card per address. The chosen card has a burgundy border and a filled radio; the others a hairline border. Each card: radio, a tinted icon tile (house for Home, briefcase for Office, pin for Other), the label, a gold "Default" badge, and an underlined burgundy "✎ Edit" on the right (opens the address form); then the name in bold, the phone as "+91 98765 43210", the address on one wrapped line ("line 1, line 2, landmark, city, state – PIN"); a hairline; and a green truck tile with "Estimated delivery" and the date range in bold green (5 to 7 business days from today, `DEFAULT_DELIVERY_DAYS`, the same range the PIN check answers with). Under the cards a dashed-outline "+ Add New Address" box and the full-width burgundy pill "Deliver Here →" (opens Order Review with the chosen address), then the faint ikat border. These are in the page, not a sticky bar, and the old "Cotton muslin wrapped dispatch" strip, the "Deliver to:" line and the "Handcrafted Saree Packaging" note are gone. The default address is chosen when the screen opens; coming back from an edit keeps the address that was chosen.
- The tab bar still shows on these screens (the "No tab bar" line above is out of date).

---

### 13.14 Checkout — Add Address (Screen 14)

**Purpose:** Full address form. Used from checkout and Profile → My Addresses.

```
┌─────────────────────────────┐
│  ←    Add Address           │
│                             │
│  Fields (all 48px height):  │
│  - Full Name (required)     │
│  - Phone +91 (required)     │
│  - Address Line 1 (required)│
│  - Address Line 2 (optional)│
│  - Landmark (optional)      │
│  - City + District (2-col)  │
│  - State + PIN Code (2-col) │
│  - Label chips: Home/Office/Other
│  - ☐ Set as default        │
│                             │
├─────────────────────────────┤
│ ┌─────────────────────────┐ │
│ │    Save Address          │ │  ← Disabled until required valid
│ └─────────────────────────┘ │
├─────────────────────────────┤
```

**Validation:**

| Field | Required | Rule |
|-------|----------|------|
| Full name | Yes | Min 2 chars |
| Phone | Yes | 10 digits, starts 6–9 |
| Line 1 | Yes | Min 5 chars |
| Line 2 | No | — |
| Landmark | No | — |
| City | Yes | Min 2 chars |
| District | Yes | Min 2 chars |
| State | Yes | Default: Odisha |
| PIN code | Yes | `/^[1-9][0-9]{5}$/` |
| Label | Yes | Default: Home |

- Errors inline below field, 12px `#C44A4A`
- Focus: border `#EEEEEE` → `#8B3A4A`
- Label chips: single select, pill shape, active `#8B3A4A` bg
- Keyboard-aware scroll
- No tab bar (checkout flow)

---

### 13.15 Checkout — Order Review (Screen 15)

**Purpose:** Final review before placing order.

```
┌─────────────────────────────┐
│  ←    Order Review          │
│                             │
│  Delivering to              │
│  ┌─────────────────────────┐│
│  │  Priya Mohanty          ││  ← Snapshotted address
│  │  123, Budha Raja Road   ││
│  │  Sambalpur, 768001      ││
│  │                Change → ││  ← Ghost link → Select Address
│  └─────────────────────────┘│
│                             │
│  Items (2)                  │
│  ┌─────────────────────────┐│
│  │ ┌─────┐                 ││  ← 60×80px image, read-only
│  │ │ img │ Pasapali Silk   ││
│  │ │     │ Red · Qty: 1    ││
│  │ └─────┘        ₹3,500  ││
│  │─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─││
│  │ ┌─────┐                 ││
│  │ │ img │ Sonepuri Cotton ││
│  │ │     │ Blue · Qty: 2   ││
│  │ └─────┘        ₹5,600  ││
│  └─────────────────────────┘│
│                             │
│  Payment                    │
│  ┌─────────────────────────┐│
│  │ ● Cash on Delivery      ││  ← Selected, #8B3A4A
│  │   Pay when you receive  ││
│  │─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─││
│  │ ○ UPI                   ││  ← Disabled, 40% opacity
│  │   Coming soon           ││
│  └─────────────────────────┘│
│                             │
│  Price Details              │
│  Subtotal (3 items)  ₹9,100│
│  Shipping              FREE│
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│  Total              ₹9,000 │  ← 16px bold
│                             │
│  📦 Estimated delivery      │
│     22–26 Nov 2026          │
├─────────────────────────────┤
│ ┌─────────────────────────┐ │  ← COD: "Place Order"
│ │     Place Order          │ │     UPI: "Proceed to Payment"
│ └─────────────────────────┘ │     Generates idempotency key
├─────────────────────────────┤
```

- Dynamic CTA: "Place Order" for COD, "Proceed to Payment" for UPI
- Button shows loading spinner during submission
- Double-tap safe (idempotency key)
- No tab bar (checkout flow)

**Redesigned to the mockup (`OrderReviewScreen`; the sketch above is the older layout):**
- Checkout header with step 2 "Review & Payment" highlighted and "Address" ticked (see 13.13). Under it a serif "Order Review" (normal text colour) and "Review your order details before placing it."
- **Delivery Address card:** a tinted pin tile, the serif heading "Delivery Address", an underlined burgundy "Change" (goes back to Select Address), the name in bold, the address on one wrapped line ("line 1, line 2, landmark, city, state – PIN") and the phone as "+91 98765 43210". (The old "VERIFIED ADDRESS" badge is gone.)
- **Order Items (n):** a card with, per item, the photo, the name in bold, "Colour · Qty: n" and the line price in bold. The invented "Western Odisha Looms" and "Sambalpuri Cluster" lines are gone.
- **Payment Method:** two cards. "Cash on Delivery (COD) / Pay when your order is delivered." is selected (burgundy border, light tint, filled radio). The second card is **Pay Online** ("UPI, cards and netbanking."), selectable when the API says online payment is switched on (`GET /payments/config`), otherwise greyed with "Not available right now". Choosing it turns the button into "Pay · ₹total": the order is saved, then the **Payment** screen opens Razorpay's checkout (web view on the phone, window over the page in a browser).
- **Price Details:** "Subtotal (n items)", "Shipping Charges" (the amount, or FREE in green), a divider and a bold "Total Payable". If the shipping rule cannot be read it says "Added when you place the order" and the total line reads "Subtotal"; the API always works the real total out when the order is placed. The mockup's "Savings (Shipping Discount)" line is not shown, because there is no separate discount: shipping is either charged or free.
- **Green strip:** a truck with "Estimated delivery" and the date range in bold green (5 to 7 business days from today; before this it was a hard-coded "22–26 Nov 2026"), and, when there is a saving, a tag with "You save ₹X on this order" (the difference to the printed prices plus the delivery charge when it is waived). Below 360px the two halves stack.
- **Place Order · ₹total:** a full-width burgundy pill at the end of the page (no longer a sticky bar), then the faint ikat border. While it works it says "Securing Order..."; a failure shows a red note above the button with the reference line. 

**Payment screen (online payment):** wordmark, a spinner with "Opening secure payment…" / "Waiting for your payment…" / "Confirming your payment…" and "Please do not close the app or press back."; the phone shows Razorpay's checkout full screen while it waits. If the window is closed the screen says "Payment not completed" (the order is saved and its stock held for a short time); if the payment fails it says "Payment failed" with the bank's own words. Both offer a burgundy "Try Again · ₹total" and an outlined "View My Order". The order is shown as paid only after the API has checked Razorpay's signature. An unpaid online order shows "Payment pending" and "Amount to Pay" on its Order Details page with a full-width "Pay Now · ₹total" above Cancel Order; if the 30 minutes pass unpaid it is cancelled ("JUHAR (Payment timed out)").

---

### 13.16 Order Success (Screen 16)

**Purpose:** Confirmation after successful order.

```
┌─────────────────────────────┐
│                             │
│                             │
│            ✓                │  ← Animated checkmark, 64px
│                             │     #3D8B63, draw-in (500ms)
│                             │
│    Order placed!            │  ← Noto Serif, 24px
│                             │     Center-aligned
│    JUH-00000042             │  ← 16px medium, #8B3A4A
│                             │     Tappable → copy to clipboard
│    Estimated delivery       │
│    22–26 Nov 2026           │  ← 14px, #6B6B6B
│                             │
│    We'll send updates to    │
│    +91 98765 43210          │
│                             │
│  ┌─────────────────────────┐│
│  │     View Order          ││  ← Primary → Order Detail
│  └─────────────────────────┘│
│    Continue Shopping →      │  ← Ghost → Home (reset nav)
└─────────────────────────────┘
```

- No back button, no tab bar
- Hardware back (Android) → Home
- Order number tap → "Copied!" toast

**Redesigned to the mockup (`OrderSuccessScreen`, `OrderPlacedArt`; the sketch above is the older layout):**
- The centred wordmark at the top (no back arrow, no steps), then a big green filled circle with a white tick and three short sparkle lines on each side (drawn in code, bounces in), with faint woven diamonds either side. A serif "Order placed!" (normal text colour) and "Thank you for choosing JUHAR and celebrating the beauty of Sambalpuri."
- **Order ID card:** a tinted bag tile, "Order ID" and the number in large bold burgundy (e.g. JUH-20261215-0001); tapping the card copies it and the copy icon turns into a tick with "Copied".
- **Order Summary:** a card with every item: its photo (looked up from the order, since the reply to placing it has none), the name, "Colour · Qty: n" and the line price in bold.
- **Payment and price card:** "Payment Method" with a wallet tile and "Cash on Delivery (COD)" (or "UPI"), a divider, then a receipt tile with "Price Details": Subtotal (n items), Shipping Charges (amount or FREE in green), a Discount line only when there is one, and a tinted "Total Payable" row with the amount in bold. All figures come from the order itself.
- **Green strip:** a truck and "Estimated delivery" with the date range in bold green. It is 5 to 7 business days counted from the day the order was placed (the API's own estimate is only the text "5–7 business days"). The old screen showed a fixed "22–26 Nov 2026" for every order; that is fixed.
- **Buttons:** a full-width burgundy pill "View Order" (opens that order) and an outlined pill "Continue Shopping" (Home), then the faint ikat border. The "MASTERPIECE RESERVED" label, the "Track this order anytime" line and the "Sacred Care & Authenticity" card are gone (the mockup has none of them). Below 360px the Order ID is set smaller and the side diamonds are smaller so nothing is cut off.

---

### Saved items (wishlist)

> **Wishlist with items (mobile, redesigned to the mockup, `WishlistScreen`):** back arrow and the JUHAR wordmark at the top (`CheckoutHeader`, no steps), serif "Wishlist", "2 saved sarees" and a two-column grid of cards (a card is a little under half the width). Each card: the saree's photo with a burgundy "10% OFF" pill (worked out from the compare-at price; none when there is no discount) and a white heart button (filled burgundy) that removes it from the wishlist; the name (two lines); two soft chips, the fabric (grid icon) and the colour (a dot in the colour's swatch, then its name), which wrap onto a second line when the names are long; the price with the compare-at price struck through; and an outlined **Add to Cart** button that turns into a filled **Go to Cart** once the colour is in the bag (the app called this "Add to Bag" before). The buttons line up along the bottom of each row. A saree that is sold out or no longer sold shows "Out of Stock" / "No longer available" instead of the button, and cannot be opened if it is no longer sold. Ikat border at the end. The mockup's faint ikat corners behind the header and tab bar are not drawn. The older row layout is replaced; the empty and logged-out states below are unchanged.

> **Implementation status:** the heart is on every shop card and on the product page; the Account tile "Wishlist" opens the list. **The feature is called "Wishlist" everywhere** (tile, page title, button labels). **Shop card:** one heart per saree, filled when any colour of it is saved. **Product page:** one heart for the selected colour; the page opens on the saved colour if there is one. **Wishlist, empty and logged-out states (mobile, redesigned to the mockup):** the same layout as the empty Cart and Orders (`EmptyStateScreen`), with a back arrow on the left (the Wishlist is opened from Account) and no heart on the right: the centred wordmark, the serif title "Wishlist", a drawn heart woven like a saree (a row of cream ikat diamonds, a striped border in gold and a row of tassels, burgundy with a darker outline, gold sparkles, on the two-ring peach backdrop; `EmptyWishlistArt`), the heading "Your wishlist is empty", "Save the sarees you love and find them here whenever you like." and a full-width pill "Browse Sarees →" (opens the Shop). Logged out it reads "Sign in to see your wishlist" (or "N on your wishlist on this phone") with a "Sign In" pill. The list with saved sarees keeps its earlier header (back button, "Wishlist", "N items"). **Wishlist (web page and mobile screen):** a card per saved colour with price, an "Add to Bag" button and a remove (bin) button. Once a colour is in the bag the button says "Go to Bag" (it opens the bag); this is read from the bag itself, so it goes back to "Add to Bag" when the bag is emptied elsewhere. **In the bag:** each item has a "Save to Wishlist" heart (turns to "Saved"); the item stays in the bag, and it works for guests too. A colour that is out of stock says "Out of Stock"; one whose product is no longer sold says "No longer available" and has no Add to Bag button and no link. While the list is loading a spinner shows (it never flashes "Sign in" at a logged-in customer). **Guests:** the hearts work and are kept on the device; the Wishlist page says "You have N on your wishlist on this device. Sign in to keep them in your account", and they move into the account at login. If Add to Bag fails the reason is shown with the Reference line (web inline, mobile alert). **Always current:** the wishlist count and the list update without a reload: at once after a tap, within a second or two when another tab of the site changes something, when the customer comes back to the tab or app, and within about 30 seconds when it was changed on another device.

---

### 13.17 Orders List (Screen 17)

> **Redesigned to the mockup (mobile).** Top bar with the JUHAR wordmark in the middle and the wishlist heart on the right, serif title "Orders", "5 orders" (all of the customer's orders), then four outlined burgundy tabs with their counts: **All**, **Active** (placed, confirmed, dispatched or shipped), **Delivered** and **Cancelled**; the chosen tab is filled burgundy. The counts come from the API's per-status `counts`; a tap on a tab asks the API for that tab's orders (`GET /orders?status=placed,confirmed,dispatched,shipped` — `status` now accepts several statuses separated by commas), so "Load more orders" and "Showing x of y" stay right inside a tab. Orders in a return or refund state show only under All. Each order is a white card: order number and "Placed on 14 Dec 2026, 9:41 PM", a coloured status pill with an icon (Order Placed orange, Confirmed burgundy tint, Dispatched amber, Shipped blue, Delivered green, Cancelled red), a divider, the first saree's photo, name (two lines), "Colour · Qty: n", "+n more items" and its price, a green **Est. Delivery** chip beside the price for orders still on their way (5–7 days counted from the order date, so it is a promise from the date of ordering, not a courier date), then "Order Total: ₹…" and a burgundy "View Details →". The chip sits beside the price, not at the far right as in the mockup, so long saree names keep two readable lines. On phones narrower than 360px the status pill drops under the date and the delivery estimate becomes a line of text. An empty tab says "No active orders right now." and so on. Faint ikat border at the end. The old "ARTISAN CERTIFIED" banner, the refresh button and the dead "Contact support" link are gone (pull down to refresh). The sketch below is the older layout.

**Purpose:** Order history with status badges. Newest first.

```
┌─────────────────────────────┐
│  ←    My Orders             │
│                             │
│  ┌─────────────────────────┐│
│  │  JUH-00000042           ││
│  │  15 Nov 2026   [Placed] ││  ← Status badge per §9.6
│  │  ┌─────┐ Pasapali Silk  ││  ← First item image 48×64px
│  │  │ img │ +1 more item   ││
│  │  └─────┘                ││
│  │  ₹9,000            →   ││  ← Tap → Order Detail
│  └─────────────────────────┘│
│                             │
│  ┌─────────────────────────┐│
│  │  JUH-00000041           ││
│  │  12 Nov 2026 [Delivered]││
│  │  ...                    ││
│  └─────────────────────────┘│
├─────────────────────────────┤
│ Home  Shop  Cart Orders Acc │
└─────────────────────────────┘
```

- Paginated, pull-to-refresh. 20 orders load first; an outlined "Load more orders" button under the list adds the next 20, and the footer says "Showing 20 of 55 orders" (then "All 55 orders shown"). The header count is the customer's real total, not the number loaded. On the web the status chips are applied by the server and show the real number of orders in each status
- Empty and logged-out states (redesigned to the mockup) use the same layout as the empty Cart (`EmptyStateScreen`): centred wordmark with the wishlist heart, a left-aligned serif "Orders" title, a drawn picture (two cardboard parcels, the small one on the big one, each tied with a woven ribbon with cream diamonds, gold sparkles, on the soft two-ring peach backdrop; `EmptyOrdersArt`, drawn in code), a serif heading, one line of text, a full-width filled pill button and the faint ikat border along the bottom. **Not logged in:** "Log in to view your orders" / "Track your deliveries and view your order history in one place." / "Log In →" (opens Account). **Logged in, no orders:** "No orders yet" / "When you place an order, you can track it here." / "Start Shopping →" (opens Shop). The screen title is in the normal text colour, not burgundy.
- Shimmer: 3 card placeholders

---

### Error references (all apps)

When an API call fails, the error message in the web and mobile apps (sign-in, saving an address, adding to the bag, placing an order) has a small line under it: `Reference: <id>` with a **Copy** button (11 to 12px, tertiary text colour, so it stays out of the way). A customer can read the id out to support, who search the logs for `req=<id>`. Where the error is an alert box (mobile "Add to Bag"), the line is added to the alert text. Nothing is shown when there is no id, for example when the network is down (the message then says "We could not reach the server. Please check your internet connection and try again."). The message itself is always a plain sentence a customer can act on ("Sorry, one of the sarees in your bag is not in stock in the quantity you asked for. Please check your bag and try again."), never a code such as `INSUFFICIENT_STOCK`: the API sends the code separately and the wording comes from one catalog in the API. Admin: each row of the Orders table shows the customer's user id (`ID 683855ca`, a Copy button copies the full id).

---

### 13.18 Order Detail (Screen 18)

> **Redesigned to the mockup (mobile).** Header is the back arrow and the JUHAR wordmark (`CheckoutHeader`, no steps). Serif title "Order Details", "Order ID: JUH-… ⧉" (tap copies, shows "Copied"), "Placed on 14 Dec 2026, 9:41 PM". An **Order Status** card with a green "Estimated Delivery" chip (5–7 days counted from the order date; hidden when cancelled, delivered or in a return) above a five-step timeline: Order Placed, Confirmed, Dispatched, Shipped, Delivered (the labels the mockup uses). Done steps are green with their date and time, upcoming steps show a short hint, and the Shipped step also says "Your order is on its way to your delivery address." Then **Order Items (n)** (tap opens the saree), **Delivery Address** (pin tile, name, phone, one-line address; the old hard-coded "HOME" badge is gone), and **Payment Summary** (Cash on Delivery with "Pay cash when your order is delivered", then Subtotal, Shipping Charges/FREE, any Discount, and a tinted "Total Payable"). **Tracking Information** (once the order has a shipment): a courier tile (a truck icon; we do not use the courier's real logo), "Courier Partner" with its name, "Tracking Number" with a tap-to-copy icon, and a burgundy **Track Shipment** button that opens the courier's page. The page is the shop's saved tracking link when there is one (`trackingUrl`, https only), otherwise the India Post tracking page (which cannot be filled in for the customer, so the number is copied first, ready to paste); for any other courier the button is not shown. The button drops under the details when the row is too narrow. Return-label cards and refund rows still show when they apply. Bottom row: outlined **Cancel Order** (only while the order is placed or confirmed; asks "Cancel this order?" first) and filled **Contact Support** (labelled "Support" under 360px), which now opens an email to hello@juhar.co.in with the order number in the subject instead of the old placeholder WhatsApp number. **Cancelling** opens a bottom sheet (`CancelOrderSheet`): a parcel-with-a-cross picture, serif "Cancel this order?", "Are you sure you want to cancel your order? This action cannot be undone.", an optional "Reason for cancellation" dropdown (Changed my mind, Ordered by mistake, Found a better price elsewhere, Delivery is taking too long, Want to change the address, size or colour, Other — the pick is saved with the cancellation), a green refund note, a filled **Keep My Order** and an outlined **Yes, Cancel Order**. The refund note is the mockup's "5–7 business days to your original payment method" only for orders paid online; a Cash on Delivery order (the only kind today) shows "Nothing to refund — you have not paid anything yet" instead, so we never promise a refund that does not exist. Tapping outside the sheet or Keep My Order closes it. **A cancelled order** swaps the status card for an **Order Cancelled** card: a parcel-with-a-cross tile, serif "Order Cancelled" and "Your order has been cancelled.", then rows **Cancelled on** (date and time), **Cancelled by** ("You (Customer)" or "JUHAR (Shop)", worked out by the API as `cancelledBy`: the shop leaves an audit entry when it cancels, the customer's own cancellation leaves none) and **Cancellation Reason** (left out when the customer gave none). For an order paid online with a refund on the way, a green strip says "Refund Initiated" (or "Refund Completed") with the amount and "within 5–7 business days" (the mockup said 3–5 here and 5–7 on the cancel sheet; we use 5–7 in both places). Cash on Delivery orders have nothing to refund, so there is no strip. The item card gets a **Buy Again** button that puts the same colour back in the bag and opens the bag (it says so if the saree is sold out). Payment Summary shows the payment method ("Online (UPI)" with "Paid online", or "Cash on Delivery (COD)" with "Nothing was charged."), one **Order Total** row and, when a refund is due, a tinted **Amount to be Refunded** row. The mockup's "Paid on <date>" under UPI is left out: the order page does not carry a payment date, and online payment is not live yet. The mockup's "Download Invoice" button is **not built** because the app and API have no invoice feature. Ikat border at the end. The sketch below is the older layout.

**Purpose:** Full order info with status timeline, tracking, items, address.

```
┌─────────────────────────────┐
│  ←    JUH-00000042          │
│                             │
│  Order Status               │
│  ┌─────────────────────────┐│
│  │  ● Placed    15 Nov     ││  ← Completed: #3D8B63 filled
│  │  │                      ││     Connecting line: #3D8B63
│  │  ● Confirmed  15 Nov    ││
│  │  │                      ││
│  │  ○ Dispatched           ││  ← Future: #EEEEEE unfilled
│  │  │                      ││
│  │  ○ Shipped              ││
│  │  │                      ││
│  │  ○ Delivered             ││
│  └─────────────────────────┘│     Staggered animation (100ms/step)
│                             │
│  Tracking                   │  ← Only when status ≥ shipped
│  ┌─────────────────────────┐│
│  │  India Post             ││
│  │  EE123456789IN  Copy →  ││  ← Tap copies, "Copied!" toast
│  └─────────────────────────┘│
│                             │
│  Items (2)                  │  ← Snapshotted from order time
│  ┌─────────────────────────┐│
│  │ ┌─────┐ Pasapali Silk   ││
│  │ │ img │ Red · Qty: 1    ││
│  │ └─────┘        ₹3,500  ││
│  └─────────────────────────┘│
│                             │
│  Delivery Address           │  ← Snapshotted address
│  ┌─────────────────────────┐│
│  │  Priya Mohanty          ││
│  │  123, Budha Raja Road   ││
│  │  Sambalpur, 768001      ││
│  └─────────────────────────┘│
│                             │
│  Payment                    │
│  ┌─────────────────────────┐│
│  │  Cash on Delivery       ││
│  │  Subtotal        ₹9,100 ││
│  │  Shipping          FREE ││
│  │  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  ││
│  │  Total           ₹9,000 ││
│  └─────────────────────────┘│
│                             │
│  ┌─────────────────────────┐│
│  │  💬 Need help?          ││  ← Opens WhatsApp with order #
│  │  Contact us on WhatsApp ││
│  │                  Open → ││
│  └─────────────────────────┘│
│                             │
├─────────────────────────────┤
│ Home  Shop  Cart Orders Acc │
└─────────────────────────────┘
```

- Tap an item to open its saree (app and website), which is the way from a delivered order to the Reviews screen and its "Write a Review" button
- Older notes (superseded): cancel button and WhatsApp link, now replaced as described above

---

### 13.19 Profile / Account (Screen 19)

> **Redesigned to the mockup (mobile).** Serif title "Account"; a burgundy gradient card (deep burgundy on the left to the brand burgundy on the right, a faint ikat pattern fading in on the right; `AccountCardBackdrop`) with a peach circle holding the initials in serif burgundy, a thin divider, the name in serif white, the phone as "+91 98765 00010", and a white pencil on the right that opens the name screen. Three tiles with burgundy line icons: **My Orders** ("N orders"), **My Wishlist** ("N items"), **Addresses** ("N saved"); on phones narrower than 360px the tiles use smaller names and drop their arrows. Section titles "Preferences" (card with a "Dark Mode" switch) and "Help & Information" (FAQs, Help & Support, About JUHAR, Terms & Conditions, Privacy Policy, Delete my account & data). An outlined burgundy "Log Out" button, "JUHAR · Version x.y.z" (read from the app's own version), and a faint ikat border under the last line. Pull down to refresh the counts. Help & Support opens an email to the shop; Terms, Privacy and Delete open the website's legal pages; FAQs and About open the website's `/faq` and `/about` pages. The sketch below is the older layout.

**Purpose:** User profile and account menu. Option C layout.

```
┌─────────────────────────────┐
│    Account                  │  ← Noto Serif, 24px
│                             │
│  ┌─────────────────────────┐│
│  │ ┌────┐  Priya Mohanty  ││  ← Avatar 56px left, info right
│  │ │ PM │  +91 98765 43210││     Initials: #8B3A4A bg, white
│  │ └────┘                  ││
│  └─────────────────────────┘│
│                             │
│  ┌──────┐ ┌──────┐ ┌──────┐│  ← Quick action tiles
│  │  📦  │ │  ♡   │ │  📍  ││     56×56px, white bg, hairline
│  │Orders│ │Saved │ │Addr. ││     12px radius, icon + 11px label
│  └──────┘ └──────┘ └──────┘│
│                             │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│                             │
│  👤  Edit Profile        → │  ← Flat rows, 52px height
│  ❓  FAQs                → │     Lucide icons + labels
│  💬  Help & Support      → │     Hairline dividers
│                             │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│  🚪  Log Out               │  ← #C44A4A text
│                             │
├─────────────────────────────┤
│ Home  Shop  Cart Orders Acc │
└─────────────────────────────┘
```

**Not logged in:** Lucide `user` 48px + "Log in to your account" + "View orders, save addresses, and more." + "Log In" primary button

- Quick tiles: Orders → Screen 17, Saved → Wishlist, Addr → Screen 20
- Edit Profile → bottom sheet or screen for name/email edit
- FAQs → Screen 22
- Help & Support → WhatsApp
- Log Out: alert confirmation → clears tokens → Home
- Avatar: initials from name; if no name: Lucide `user` icon

---

### 13.20 My Addresses (Screen 20)

**Purpose:** Manage saved addresses.

> **Empty state (mobile, redesigned to the mockup):** with no saved addresses the screen is the shared empty-state layout (`EmptyStateScreen`, the navigator's own header is hidden): back arrow, centred wordmark, serif title "Saved Addresses", a drawn little house with an ikat-woven roof hung with tassels, a window, a woven diamond on the wall, an arched door, a burgundy location pin, a leafy plant and gold sparkles on the two-ring peach backdrop (`EmptyAddressesArt`), the heading "No saved addresses yet", "Save your delivery address for a faster checkout experience." and a full-width pill "+ Add New Address" (opens Add Address). With addresses, or when they cannot be loaded, the earlier list screen with its header is shown. The website's addresses page is unchanged.

> **Implementation status:** built on the website (`/account/addresses`, edit at `/account/addresses/[id]`) and in the app (Account > Addresses; the edit form is the Add Address screen opened with an address). Reached from the Account "Addresses" tile, and the pencil on the checkout address list opens the same edit form, then returns to checkout. Each card has **Edit**, **Make default** (not shown on the default) and **Delete** (asks first: the browser's confirm on the web, a native alert in the app). A customer with addresses always has exactly one default: the default's edit form shows a note instead of a switch, and deleting the default makes the most recently added remaining address the default. When 10 addresses are saved the Add button is disabled with a message. An address that was deleted elsewhere shows "This address is no longer saved" with a link back. Past orders are not affected by edits or deletes (they keep their own copy).

```
┌─────────────────────────────┐
│  ←    My Addresses          │
│                             │
│  ┌─────────────────────────┐│
│  │  Home         Default   ││  ← Label + default badge
│  │  Priya Mohanty          ││     Badge: #E8F5E9 bg, #2E7D32
│  │  123, Budha Raja Road   ││
│  │  Sambalpur, 768001      ││
│  │  +91 98765 43210        ││
│  │  ✏️ Edit    🗑 Delete    ││  ← Edit → prefilled Add Address
│  └─────────────────────────┘│     Delete → alert confirmation
│                             │
│  ┌─────────────────────────┐│
│  │  Office                 ││
│  │  ...                    ││
│  │  ✏️ Edit    🗑 Delete    ││
│  └─────────────────────────┘│
│                             │
│  ┌─────────────────────────┐│
│  │  + Add New Address      ││  ← Secondary button → Screen 14
│  └─────────────────────────┘│
├─────────────────────────────┤
│ Home  Shop  Cart Orders Acc │
└─────────────────────────────┘
```

- Max 10 addresses (API enforced)
- Default first, then newest
- Empty state: Lucide `map-pin` + "No saved addresses" + "Add Address" primary button
- Delete: native alert, not bottom sheet

---

### 13.21 Search Results (Screen 21)

**Purpose:** Text search for products.

```
┌─────────────────────────────┐
│  ┌─────────────────────────┐│
│  │ ← 🔍 pasapali silk  ✕  ││  ← Auto-focused, keyboard open
│  └─────────────────────────┘│
│  8 results                  │
│                             │
│  ┌──────────┐ ┌──────────┐ │  ← 2-column grid
│  │  img 3:4 │ │  img 3:4 │ │     Standard product card (§9.1)
│  ├──────────┤ ├──────────┤ │     Cursor pagination
│  │Name      │ │Name      │ │
│  │₹3,500    │ │₹2,200    │ │
│  └──────────┘ └──────────┘ │
├─────────────────────────────┤
│ Home  Shop  Cart Orders Acc │
└─────────────────────────────┘
```

**Empty query state:** Recent Searches (max 5, stored in AsyncStorage, removable) + Popular chips (hardcoded for pilot)

**No results:** Lucide `search` + "No results for \"query\"" + "Browse All" secondary button → Explore

- Debounced: 300ms after last keystroke
- Minimum 2 chars to search
- ✕ clears text → shows empty query state

---

### 13.22 FAQs (Screen 22)

**Purpose:** Common questions. Accordion list, hardcoded for pilot.

```
┌─────────────────────────────┐
│  ←    FAQs                  │
│                             │
│  ┌─────────────────────────┐│
│  │  How do I place an      ││
│  │  order?               ▼ ││  ← Collapsed: chevron-down
│  │─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─││
│  │  ▲ How long does        ││  ← Expanded: chevron-up
│  │    delivery take?       ││
│  │                         ││
│  │  We deliver within 5–7  ││  ← Answer: 14px, #6B6B6B
│  │  business days across   ││     Slides open (200ms ease-out)
│  │  India.                 ││
│  │─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─││
│  │  What payment methods   ││
│  │  do you accept?       ▼ ││
│  │─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─││
│  │  What is your return    ││
│  │  policy?              ▼ ││
│  │─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─││
│  │  Are these handloom     ││
│  │  sarees authentic?    ▼ ││
│  │─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─││
│  │  How do I contact       ││
│  │  support?             ▼ ││
│  └─────────────────────────┘│
│                             │
├─────────────────────────────┤
│ Home  Shop  Cart Orders Acc │
└─────────────────────────────┘
```

- Accordion: one open at a time, opening one closes others
- Chevron rotates 180° (200ms)
- Question: 14px medium, `#1A1A1A`; Answer: 14px, `#6B6B6B`
- Row height: 52px collapsed, auto expanded
- Content hardcoded in app (no CMS for pilot)

---

### 13.23 Reviews & Ratings (Screen 23)

**Purpose:** read what other customers said, and (after delivery) write one review. App: `ReviewsScreen`, opened from the row on the product page. Website: the section under the product details (`components/ProductReviews.tsx`).

```
┌─────────────────────────────┐
│  ←   Reviews                │
│                             │
│   4.0     5 ★ ████████  6   │  ← Average (large, accent) + five stars + "13 reviews";
│  ★★★★☆    4 ★ █████     4   │     a bar and count per star
│ 13 reviews 3 ★ ██        1   │
│            2 ★ ██        1   │
│            1 ★ ██        1   │
│                             │
│  ★★★★★  ✓ Verified Purchase │  ← Review card: stars, tag, title (semibold), text,
│  Great                      │     reviewer name · date
│  Beautiful saree, the weave │
│  is exactly as shown.       │
│  Ritu Mohanty · 14 Dec 2026 │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│  ...                        │
│     Load more reviews       │  ← After every 10
├─────────────────────────────┤
│ ┌─────────────────────────┐ │  ← Only for a customer whose order of this saree was
│ │     Write a Review      │ │     delivered and who has not reviewed it yet
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

- **No reviews:** "No reviews yet." (website: "No reviews yet. Buy this saree and be the first to review it!" when logged in). The summary block is hidden.
- **Write a Review button:** only when the API's `can-review` is true. Logged-out visitors and customers without a delivered order do not see it (no message either).
- **Reviewer name:** the full name saved on the profile (shown to everybody), or "Customer" when there is none.
- **Text is plain text:** HTML or script typed into a review is shown as typed. Long unbroken text wraps (website: `break-words`, `overflow-wrap:anywhere`).
- **Website, your own review:** after writing one it shows first with a "Your review" tag and a Delete link (no confirmation yet). Deleting brings the "+ Write a review" button back. There is no edit anywhere in the UI.
- **App:** no delete of your own review yet.
- **Colours:** theme tokens only (accent for stars and bars, success for "Verified purchase"), so dark mode is readable.

### 13.24 Write a Review (Screen 24)

**Purpose:** one review per saree, after delivery. App: `WriteReviewScreen` (header "Write a Review"). Website: the "Write a review" form that opens in place.

```
┌─────────────────────────────┐
│  ←   Write a Review         │
│  Pasapali Silk Saree        │  ← the saree's name
│                             │
│       Tap to rate           │
│     ★ ★ ★ ★ ☆               │  ← Tap a star (required)
│     Very Good               │  ← Poor · Fair · Good · Very Good · Excellent
│  Tell us more (optional)    │
│  ┌─────────────────────────┐│
│  │ Summary                 ││  ← optional, up to 100 characters
│  └─────────────────────────┘│
│  ┌─────────────────────────┐│
│  │ Why this rating?        ││  ← optional, up to 2000 characters
│  └─────────────────────────┘│
│  ┌─────────────────────────┐│
│  │     Submit Review       ││  ← disabled until a star is chosen
│  └─────────────────────────┘│
└─────────────────────────────┘
```

- **After sending (app):** a "Thank you!" panel ("Your review has been submitted.") with Done, which returns to the Reviews screen showing the new review (and no Write button any more). **Website:** the form closes and the review appears first, marked "Your review".
- **Website form:** "Your rating" stars, "Summary (optional)", "Tell others about this product…", button "Submit review". Sending without a star shows "Please select a star rating." (it clears when a star is chosen).
- **Rules shown as errors in plain words:** not delivered yet ("You can only review a product after it has been delivered to you."), already reviewed ("You have already submitted a review for this product.").
- **No editing** after submission, in either app.

---

## Appendix: Decision Log

| Decision | Chosen | Alternatives Considered | Reason |
|----------|--------|------------------------|--------|
| Primary color | Soft Burgundy `#8B3A4A` | Deep Maroon, Clay, Charcoal | Modern but still heritage-rooted |
| Accent color | Warm Bronze `#B5956B` | Gold, Terracotta | Subtle luxury without being flashy |
| Headline font | Noto Serif | Playfair Display, Lora, Libre Baskerville | Clean serif, pairs with DM Sans |
| Body font | DM Sans | Inter, Plus Jakarta Sans, Outfit | Same family as headline, warm geometric |
| Background | `#FAFAF7` warm off-white | Pure white, warm ivory `#FFF8F4` | Cleaner than ivory, warmer than white |
| Design approach | Clean/minimal | Heritage luxury (Stitch v1) | User preference: "not fancy, clear, simple" |
| Icons | Lucide | Ionicons, Phosphor, Material, emoji | Clean 2px stroke, great RN support, shadcn standard |
