// The JUHAR financial model (from JUHAR_Financial_Model.xlsx), as plain functions.
// Same formulas as the workbook, so the numbers match it to the rupee.

export interface Assumptions {
  gst: number;
  packaging: number;
  forwardDelivery: number;
  gatewayPct: number;
  returnPct: number;
  damagePct: number;
  cac: number;
  repeatOrderCost: number;
  taxRate: number;
  monthlyInterest: number;
  monthlyDepreciation: number;
}

export interface OverheadLine {
  name: string;
  category: string;
  earlier: number;
  revised: number;
}

export interface PriceBand {
  label: string;
  skus: number;
  avgPrice: number;
  grossMargin: number;
}

export interface MonthInput {
  month: string;
  /** Share of orders in each price band, in the same order as the bands. */
  mix: number[];
  repeatShare: number;
  orders: number;
}

export interface ModelInput {
  catalogueSize: number;
  minAppPrice: number;
  /** Monthly order counts shown in the break-even table. */
  breakEvenOrders: number[];
  assumptions: Assumptions;
  overheads: OverheadLine[];
  bands: PriceBand[];
  months: MonthInput[];
}

export interface BandResult {
  netRevenue: number;
  weaverCost: number;
  grossProfit: number;
  cm1: number;
  cm2New: number;
  cm2Pct: number;
}

export interface MonthResult {
  month: string;
  orders: number;
  asp: number;
  billing: number;
  netRevenue: number;
  cogs: number;
  grossProfit: number;
  fulfilment: number;
  cm1: number;
  marketing: number;
  cm2: number;
  overhead: number;
  ebitda: number;
  da: number;
  interest: number;
  pbt: number;
  tax: number;
  netProfit: number;
  netMargin: number;
  /** Orders needed to cover fixed costs at this month's contribution per order, or null if CM2 is not positive. */
  breakEvenUnits: number | null;
}

export const totalOverhead = (lines: OverheadLine[]): number =>
  lines.reduce((s, l) => s + (l.revised || 0), 0);

export function bandResults(input: ModelInput): BandResult[] {
  const a = input.assumptions;
  const variablePct = a.gatewayPct + a.returnPct + a.damagePct;
  return input.bands.map((b) => {
    const netRevenue = b.avgPrice / (1 + a.gst);
    const weaverCost = netRevenue * (1 - b.grossMargin);
    const grossProfit = netRevenue - weaverCost;
    const cm1 = grossProfit - a.packaging - a.forwardDelivery - b.avgPrice * variablePct;
    const cm2New = cm1 - a.cac;
    return { netRevenue, weaverCost, grossProfit, cm1, cm2New, cm2Pct: cm2New / netRevenue };
  });
}

export function monthlyPL(input: ModelInput): MonthResult[] {
  const a = input.assumptions;
  const bands = bandResults(input);
  const overhead = totalOverhead(input.overheads);
  const variablePct = a.gatewayPct + a.returnPct + a.damagePct;
  return input.months.map((m) => {
    const asp = m.mix.reduce((s, w, i) => s + w * input.bands[i].avgPrice, 0);
    const billing = m.orders * asp;
    const netRevenue = billing / (1 + a.gst);
    const cogs = m.orders * m.mix.reduce((s, w, i) => s + w * bands[i].weaverCost, 0);
    const grossProfit = netRevenue - cogs;
    const fulfilment = m.orders * (a.packaging + a.forwardDelivery) + billing * variablePct;
    const cm1 = grossProfit - fulfilment;
    const marketing = m.orders * (a.cac * (1 - m.repeatShare) + a.repeatOrderCost * m.repeatShare);
    const cm2 = cm1 - marketing;
    const ebitda = cm2 - overhead;
    const pbt = ebitda - a.monthlyDepreciation - a.monthlyInterest;
    const tax = Math.max(0, pbt) * a.taxRate;
    const netProfit = pbt - tax;
    const fixed = overhead + a.monthlyDepreciation + a.monthlyInterest;
    return {
      month: m.month,
      orders: m.orders,
      asp,
      billing,
      netRevenue,
      cogs,
      grossProfit,
      fulfilment,
      cm1,
      marketing,
      cm2,
      overhead,
      ebitda,
      da: a.monthlyDepreciation,
      interest: a.monthlyInterest,
      pbt,
      tax,
      netProfit,
      netMargin: netRevenue ? netProfit / netRevenue : 0,
      breakEvenUnits: cm2 > 0 && m.orders > 0 ? Math.ceil(fixed / (cm2 / m.orders)) : null,
    };
  });
}

export function summary(results: MonthResult[]) {
  const first = results[0];
  return {
    monthlyOverhead: first?.overhead ?? 0,
    month1Asp: first?.asp ?? 0,
    month1ContributionPerOrder: first && first.orders ? first.cm2 / first.orders : 0,
    month1BreakEven: first?.breakEvenUnits ?? null,
    yearBilling: results.reduce((s, r) => s + r.billing, 0),
    yearNetProfit: results.reduce((s, r) => s + r.netProfit, 0),
  };
}

/** Net profit at a given monthly order count, using month-1 contribution per order (the workbook's "Break even" sheet). */
export function breakEvenAt(input: ModelInput, results: MonthResult[], orders: number) {
  const a = input.assumptions;
  const perOrder = results[0] && results[0].orders ? results[0].cm2 / results[0].orders : 0;
  const fixed = a.monthlyInterest + a.monthlyDepreciation + totalOverhead(input.overheads);
  const pbt = orders * perOrder - fixed;
  return { orders, perOrder, fixed, pbt, netProfit: pbt - Math.max(0, pbt) * a.taxRate };
}

/** Total of a month's mix; it should be 1 (100%). */
export const mixTotal = (m: MonthInput): number => m.mix.reduce((s, w) => s + w, 0);
export const mixOk = (m: MonthInput): boolean => Math.abs(mixTotal(m) - 1) < 0.0005;

// ── Row edits that keep every month's mix the same length as the bands ──

export function addBand(input: ModelInput, band: PriceBand): ModelInput {
  return { ...input, bands: [...input.bands, band], months: input.months.map((m) => ({ ...m, mix: [...m.mix, 0] })) };
}

export function removeBand(input: ModelInput, index: number): ModelInput {
  if (input.bands.length <= 1) return input;
  return {
    ...input,
    bands: input.bands.filter((_, i) => i !== index),
    months: input.months.map((m) => ({ ...m, mix: m.mix.filter((_, i) => i !== index) })),
  };
}

export function addMonth(input: ModelInput): ModelInput {
  const last = input.months[input.months.length - 1];
  const next: MonthInput = last
    ? { ...last, month: 'New month', mix: [...last.mix] }
    : { month: 'New month', mix: input.bands.map((_, i) => (i === 0 ? 1 : 0)), repeatShare: 0, orders: 0 };
  return { ...input, months: [...input.months, next] };
}

export function removeMonth(input: ModelInput, index: number): ModelInput {
  if (input.months.length <= 1) return input;
  return { ...input, months: input.months.filter((_, i) => i !== index) };
}

/** Fills in anything missing from older saved data, and makes every mix match the band count. */
export function normalizeInput(raw: Partial<ModelInput> | null | undefined, defaults: ModelInput): ModelInput {
  const r = raw ?? {};
  const bands = r.bands?.length ? r.bands : defaults.bands;
  const months = (r.months?.length ? r.months : defaults.months).map((m) => ({
    ...m,
    mix: bands.map((_, i) => m.mix?.[i] ?? 0),
  }));
  return {
    catalogueSize: r.catalogueSize ?? defaults.catalogueSize,
    minAppPrice: r.minAppPrice ?? defaults.minAppPrice,
    breakEvenOrders: r.breakEvenOrders?.length ? r.breakEvenOrders : defaults.breakEvenOrders,
    assumptions: { ...defaults.assumptions, ...r.assumptions },
    overheads: r.overheads ?? defaults.overheads,
    bands,
    months,
  };
}
