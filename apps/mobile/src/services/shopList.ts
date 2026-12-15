// What the Shop screen asks the API for: the sort menu, the filters and the request parameters.

export type ShopSort = 'newest' | 'price_asc' | 'price_desc';

export const SORT_OPTIONS: { value: ShopSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

export const SHOP_PAGE_SIZE = 20;

export function sortLabel(sort: ShopSort): string {
  return SORT_OPTIONS.find((o) => o.value === sort)?.label ?? SORT_OPTIONS[0].label;
}

/** The text on the Sort button: "Sort: Newest", or the price order on its own (it already says what it is). */
export function sortButtonLabel(sort: ShopSort): string {
  return sort === 'newest' ? `Sort: ${sortLabel(sort)}` : sortLabel(sort);
}

// ── Search ──

/** A search shorter than this is not sent (one letter would match almost everything). */
export const MIN_SEARCH_LENGTH = 2;

/** The text to search for: trimmed, or '' when it is too short to search. */
export function effectiveSearch(text: string | undefined): string {
  const trimmed = (text ?? '').trim();
  return trimmed.length >= MIN_SEARCH_LENGTH ? trimmed : '';
}

// ── Filters ──

export interface ShopFilters {
  /** a saree matching any of the chosen fabrics / weaves / colours is shown (none chosen = no limit) */
  fabric: string[];
  weaveMethod: string[];
  color: string[];
  /** price limits as typed, in rupees ('' = no limit) */
  minRupees: string;
  maxRupees: string;
  /** only sarees that are in stock */
  inStock: boolean;
}

export const NO_FILTERS: ShopFilters = { fabric: [], weaveMethod: [], color: [], minRupees: '', maxRupees: '', inStock: false };

export type FilterKey = 'fabric' | 'weaveMethod' | 'color' | 'price' | 'inStock';

/** Whole rupees typed by a customer ("2,000", " 5000 "), or null when empty or not a number. */
export function parseRupees(text: string): number | null {
  const digits = text.replace(/[,\s₹]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  const n = Number(digits);
  return Number.isSafeInteger(n) && n <= 10_000_000 ? n : null;
}

/** Says what is wrong with the price limits, or null when they are fine. */
export function priceRangeError(f: ShopFilters): string | null {
  const hasMin = f.minRupees.trim() !== '';
  const hasMax = f.maxRupees.trim() !== '';
  const min = parseRupees(f.minRupees);
  const max = parseRupees(f.maxRupees);
  if (hasMin && min === null) return 'Enter the lowest price as a whole number of rupees';
  if (hasMax && max === null) return 'Enter the highest price as a whole number of rupees';
  if (min !== null && max !== null && min > max) return 'The lowest price is more than the highest price';
  return null;
}

const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');

/** The filters that are switched on, as removable chips (each fabric, weave and colour, a price range, in stock). */
export function filterChips(f: ShopFilters): { key: FilterKey; value?: string; label: string }[] {
  const chips: { key: FilterKey; value?: string; label: string }[] = [];
  for (const key of ['fabric', 'weaveMethod', 'color'] as const) {
    for (const value of f[key]) chips.push({ key, value, label: value });
  }
  if (!priceRangeError(f)) {
    const min = parseRupees(f.minRupees);
    const max = parseRupees(f.maxRupees);
    if (min !== null && max !== null) chips.push({ key: 'price', label: `${rupees(min)} to ${rupees(max)}` });
    else if (min !== null) chips.push({ key: 'price', label: `From ${rupees(min)}` });
    else if (max !== null) chips.push({ key: 'price', label: `Up to ${rupees(max)}` });
  }
  if (f.inStock) chips.push({ key: 'inStock', label: 'In stock' });
  return chips;
}

export function activeFilterCount(f: ShopFilters): number {
  return filterChips(f).length;
}

/** The filters with one chip switched off (for a fabric, weave or colour, the one value the chip shows). */
export function removeFilter(f: ShopFilters, key: FilterKey, value?: string): ShopFilters {
  if (key === 'price') return { ...f, minRupees: '', maxRupees: '' };
  if (key === 'inStock') return { ...f, inStock: false };
  return { ...f, [key]: f[key].filter((v) => v !== value) };
}

/** The query parameters for one page of the Shop list. Empty filters are left out. */
export function shopQuery(options: {
  categoryId?: string | null;
  search?: string;
  sort?: ShopSort;
  filters?: ShopFilters;
  cursor?: string | null;
  limit?: number;
}): Record<string, string | string[]> {
  const params: Record<string, string | string[]> = {
    limit: String(options.limit ?? SHOP_PAGE_SIZE),
    sortBy: options.sort ?? 'newest',
  };
  if (options.categoryId) params.categoryId = options.categoryId;
  const search = effectiveSearch(options.search);
  if (search) params.search = search;

  const f = options.filters;
  if (f) {
    // several values go as a repeated parameter (fabric=A&fabric=B): a saree matching any of them is shown
    if (f.fabric.length > 0) params.fabric = f.fabric;
    if (f.weaveMethod.length > 0) params.weaveMethod = f.weaveMethod;
    if (f.color.length > 0) params.color = f.color;
    if (f.inStock) params.inStock = 'true';
    // the API wants paise; limits that make no sense (not a number, lowest above highest) are not sent
    if (!priceRangeError(f)) {
      const min = parseRupees(f.minRupees);
      const max = parseRupees(f.maxRupees);
      if (min !== null && min > 0) params.minPrice = String(min * 100);
      if (max !== null) params.maxPrice = String(max * 100);
    }
  }
  if (options.cursor) params.cursor = options.cursor;
  return params;
}
