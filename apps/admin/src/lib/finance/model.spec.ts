// Checks the TypeScript model against the figures the Excel workbook produced.
import { DEFAULT_INPUT } from './defaults';
import { addBand, addMonth, breakEvenAt, mixOk, normalizeInput, removeBand, removeMonth, monthlyPL, summary, totalOverhead, bandResults } from './model';

describe('finance model matches the workbook', () => {
  const rows = monthlyPL(DEFAULT_INPUT);
  const s = summary(rows);

  it('overhead total', () => expect(totalOverhead(DEFAULT_INPUT.overheads)).toBe(24900));
  it('band 1 CM2', () => expect(bandResults(DEFAULT_INPUT)[0].cm2New).toBeCloseTo(846.7, 1));
  it('April 2027', () => {
    expect(rows[0].asp).toBeCloseTo(6675, 6);
    expect(rows[0].netRevenue).toBeCloseTo(127142.9, 1);
    expect(rows[0].cm2).toBeCloseTo(23441.0, 1);
    expect(rows[0].netProfit).toBeCloseTo(-1459.0, 1);
    expect(rows[0].breakEvenUnits).toBe(22);
  });
  it('March 2028', () => {
    expect(rows[11].netProfit).toBeCloseTo(100091.2, 1);
    expect(rows[11].breakEvenUnits).toBe(14);
  });
  it('summary', () => {
    expect(s.yearBilling).toBeCloseTo(5271400, 0);
    expect(s.yearNetProfit).toBeCloseTo(557600.4, 1);
    expect(s.month1ContributionPerOrder).toBeCloseTo(1172.05, 1);
  });
  it('break-even sheet row', () => {
    expect(breakEvenAt(DEFAULT_INPUT, rows, 25).netProfit).toBeCloseTo(3300.9, 1);
    expect(breakEvenAt(DEFAULT_INPUT, rows, 10).netProfit).toBeCloseTo(-13179.5, 1);
  });
});

describe('row edits', () => {
  it('every default month mix adds to 100%', () => expect(DEFAULT_INPUT.months.every(mixOk)).toBe(true));
  it('adding and removing a band keeps mixes aligned', () => {
    const more = addBand(DEFAULT_INPUT, { label: 'x', skus: 1, avgPrice: 1000, grossMargin: 0.3 });
    expect(more.months.every((m) => m.mix.length === 8)).toBe(true);
    const back = removeBand(more, 7);
    expect(monthlyPL(back)[0].netProfit).toBeCloseTo(-1459.0, 1);
  });
  it('adds and removes months, never the last one', () => {
    expect(addMonth(DEFAULT_INPUT).months).toHaveLength(13);
    let one = DEFAULT_INPUT;
    for (let i = 0; i < 20; i++) one = removeMonth(one, 0);
    expect(one.months).toHaveLength(1);
  });
  it('fills gaps from older saved data', () => {
    const old = { assumptions: { cac: 300 } } as never;
    const n = normalizeInput(old, DEFAULT_INPUT);
    expect(n.assumptions.cac).toBe(300);
    expect(n.assumptions.gst).toBe(0.05);
    expect(n.catalogueSize).toBe(150);
  });
});
