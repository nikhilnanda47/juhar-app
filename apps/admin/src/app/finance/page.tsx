'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../services/api';
import { DEFAULT_INPUT } from '../../lib/finance/defaults';
import {
  addBand, addMonth, bandResults, breakEvenAt, mixOk, mixTotal, monthlyPL, normalizeInput, removeBand, removeMonth,
  summary, totalOverhead, type Assumptions, type ModelInput, type MonthResult,
} from '../../lib/finance/model';
import styles from './finance.module.css';

const STORE_KEY = 'juhar_finance_model_v1';
const inr = (n: number) => `${n < 0 ? '−' : ''}₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`;
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const round5 = (n: number) => Math.round(n * 1e5) / 1e5;

function load(): ModelInput {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalizeInput(JSON.parse(raw) as Partial<ModelInput>, DEFAULT_INPUT);
  } catch { /* fall back to defaults */ }
  return DEFAULT_INPUT;
}

/** A number box. With `percent`, the stored fraction 0.05 is shown and typed as 5. */
function Num({ value, onChange, step = 1, width = 90, percent = false }: {
  value: number; onChange: (v: number) => void; step?: number; width?: number; percent?: boolean;
}) {
  const shown = percent ? round5(value * 100) : value;
  return (
    <input
      className={styles.num}
      style={{ width }}
      type="number"
      step={step}
      value={Number.isFinite(shown) ? shown : 0}
      onChange={(e) => {
        const v = parseFloat(e.target.value) || 0;
        onChange(percent ? round5(v / 100) : v);
      }}
    />
  );
}

function Text({ value, onChange, width = 130 }: { value: string; onChange: (v: string) => void; width?: number }) {
  return <input className={styles.text} style={{ width }} value={value} onChange={(e) => onChange(e.target.value)} />;
}

function Del({ onClick, label }: { onClick: () => void; label: string }) {
  return <button className={styles.del} onClick={onClick} aria-label={label} title={label}>×</button>;
}

const ASSUMPTION_ROWS: { label: string; key: keyof Assumptions; step: number; percent?: boolean; basis: string }[] = [
  { label: 'GST', key: 'gst', step: 0.5, percent: true, basis: 'Illustrative; unstitched sarees' },
  { label: 'Packaging / order (₹)', key: 'packaging', step: 5, basis: 'Estimate' },
  { label: 'Ekart forward delivery (₹)', key: 'forwardDelivery', step: 5, basis: 'Rate card pending' },
  { label: 'Payment gateway', key: 'gatewayPct', step: 0.1, percent: true, basis: 'Estimate' },
  { label: 'Return / RTO provision', key: 'returnPct', step: 0.1, percent: true, basis: 'Estimate of loss, not return rate' },
  { label: 'Unrecovered damage', key: 'damagePct', step: 0.1, percent: true, basis: 'Estimate' },
  { label: 'New customer CAC (₹)', key: 'cac', step: 10, basis: 'Planning target' },
  { label: 'Repeat order retention cost (₹)', key: 'repeatOrderCost', step: 10, basis: 'Planning target' },
  { label: 'Income tax', key: 'taxRate', step: 1, percent: true, basis: 'Illustrative effective rate' },
  { label: 'Monthly interest (₹)', key: 'monthlyInterest', step: 100, basis: 'Bootstrapped' },
  { label: 'Monthly depreciation (₹)', key: 'monthlyDepreciation', step: 100, basis: 'Excluded for now' },
];

const PL_COLS: [string, (r: MonthResult) => string][] = [
  ['Billing', (r) => inr(r.billing)], ['Net revenue', (r) => inr(r.netRevenue)], ['COGS', (r) => inr(r.cogs)],
  ['Gross profit', (r) => inr(r.grossProfit)], ['Fulfilment', (r) => inr(r.fulfilment)], ['CM1', (r) => inr(r.cm1)],
  ['Marketing', (r) => inr(r.marketing)], ['CM2', (r) => inr(r.cm2)], ['Cash overhead', (r) => inr(r.overhead)],
  ['EBITDA', (r) => inr(r.ebitda)], ['D&A', (r) => inr(r.da)], ['Interest', (r) => inr(r.interest)], ['PBT', (r) => inr(r.pbt)],
  ['Tax', (r) => inr(r.tax)], ['Net profit', (r) => inr(r.netProfit)], ['Net margin', (r) => pct(r.netMargin)],
  ['Break-even orders', (r) => (r.breakEvenUnits === null ? 'N/A' : String(r.breakEvenUnits))],
];

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.card}>
      <h2>{title}{aside && <span className={styles.total}>{aside}</span>}</h2>
      {children}
    </section>
  );
}

export default function FinancePage() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [input, setInput] = useState<ModelInput>(DEFAULT_INPUT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api.getMe().then((u) => setAllowed(u.role === 'owner')).catch(() => setAllowed(false));
    setInput(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(input)); } catch { /* storage blocked */ }
  }, [input, ready]);

  const rows = useMemo(() => monthlyPL(input), [input]);
  const bands = useMemo(() => bandResults(input), [input]);
  const s = useMemo(() => summary(rows), [rows]);
  const a = input.assumptions;
  const skuTotal = input.bands.reduce((t, b) => t + b.skus, 0);
  const badMixes = input.months.filter((m) => !mixOk(m)).length;

  const patch = (p: Partial<ModelInput>) => setInput({ ...input, ...p });
  const setA = (k: keyof Assumptions, v: number) => patch({ assumptions: { ...a, [k]: v } });
  const setMonth = (i: number, p: Partial<ModelInput['months'][number]>) =>
    patch({ months: input.months.map((m, j) => (j === i ? { ...m, ...p } : m)) });
  const setMix = (i: number, b: number, v: number) =>
    setMonth(i, { mix: input.months[i].mix.map((w, k) => (k === b ? v : w)) });
  const setOverhead = (i: number, p: Partial<ModelInput['overheads'][number]>) =>
    patch({ overheads: input.overheads.map((o, j) => (j === i ? { ...o, ...p } : o)) });
  const setBand = (i: number, p: Partial<ModelInput['bands'][number]>) =>
    patch({ bands: input.bands.map((b, j) => (j === i ? { ...b, ...p } : b)) });
  const setBreakEven = (i: number, v: number) => patch({ breakEvenOrders: input.breakEvenOrders.map((n, j) => (j === i ? v : n)) });

  if (allowed === false) {
    return <AdminLayout title="Finance"><div className={styles.card}>The finance model is only visible to owners.</div></AdminLayout>;
  }
  if (allowed === null) return <AdminLayout title="Finance"><div className={styles.card}>Loading…</div></AdminLayout>;

  const reset = (
    <button className={styles.reset} onClick={() => { if (confirm('Reset every input to the original model?')) setInput(DEFAULT_INPUT); }}>
      Reset to original
    </button>
  );

  const cards: [string, string, string][] = [
    ['Monthly cash overhead', inr(s.monthlyOverhead), 'Revised per discussion'],
    ['Month 1 average app price', inr(s.month1Asp), 'Conservative mix'],
    ['Month 1 contribution / order', inr(s.month1ContributionPerOrder), 'After CAC'],
    ['Month 1 break-even', s.month1BreakEven === null ? 'N/A' : `${s.month1BreakEven} orders`, 'Accounting break-even'],
    ['Year 1 billing', inr(s.yearBilling), 'Illustrative volume scenario'],
    ['Year 1 net profit', inr(s.yearNetProfit), 'Monthly tax approximation'],
    ['Catalogue SKUs', String(skuTotal), skuTotal === input.catalogueSize ? `Matches target of ${input.catalogueSize}` : `Target is ${input.catalogueSize}`],
  ];

  return (
    <AdminLayout title="Finance" subtitle="Plan model" actions={reset}>
      <p className={styles.note}>
        Edits are saved in this browser only and are not shared with the team yet. Starting figures match JUHAR_Financial_Model.xlsx.
      </p>

      <div className={styles.cards}>
        {cards.map(([label, value, hint]) => (
          <div key={label} className={styles.stat}>
            <div className={styles.statLabel}>{label}</div>
            <div className={styles.statValue}>{value}</div>
            <div className={styles.statHint}>{hint}</div>
          </div>
        ))}
      </div>

      <div className={styles.grid2}>
        <section className={styles.card}>
          <h2>Assumptions</h2>
          {ASSUMPTION_ROWS.map((r) => (
            <label key={r.key} className={styles.row}>
              <span>{r.label} <em>{r.basis}</em></span>
              <span className={styles.unit}>
                <Num value={a[r.key]} step={r.step} percent={r.percent} onChange={(v) => setA(r.key, v)} />
                {r.percent && '%'}
              </span>
            </label>
          ))}
          <label className={styles.row}>
            <span>Monthly overhead (₹) <em>Linked to the overhead list</em></span>
            <strong>{inr(totalOverhead(input.overheads))}</strong>
          </label>
          <label className={styles.row}>
            <span>Catalogue size <em>Agreed</em></span>
            <Num value={input.catalogueSize} onChange={(v) => patch({ catalogueSize: v })} />
          </label>
          <label className={styles.row}>
            <span>Minimum app price (₹) <em>Agreed</em></span>
            <Num value={input.minAppPrice} step={100} onChange={(v) => patch({ minAppPrice: v })} />
          </label>
          {input.bands.some((b) => b.avgPrice < input.minAppPrice) && (
            <p className={styles.warn}>A price band's average price is below the minimum app price.</p>
          )}
        </section>

        <section className={styles.card}>
          <h2>Overheads (₹/month) <span className={styles.total}>{inr(totalOverhead(input.overheads))}</span></h2>
          <div className={styles.scroll}>
            <table className={styles.table}>
              <thead><tr><th>Expense</th><th>Category</th><th>Earlier</th><th>Revised</th><th /></tr></thead>
              <tbody>
                {input.overheads.map((o, i) => (
                  <tr key={i}>
                    <td><Text value={o.name} width={170} onChange={(v) => setOverhead(i, { name: v })} /></td>
                    <td><Text value={o.category} width={90} onChange={(v) => setOverhead(i, { category: v })} /></td>
                    <td><Num value={o.earlier} step={100} width={80} onChange={(v) => setOverhead(i, { earlier: v })} /></td>
                    <td><Num value={o.revised} step={100} width={80} onChange={(v) => setOverhead(i, { revised: v })} /></td>
                    <td><Del label={`Remove ${o.name}`} onClick={() => patch({ overheads: input.overheads.filter((_, j) => j !== i) })} /></td>
                  </tr>
                ))}
                <tr className={styles.sumRow}>
                  <td>Total cash overhead</td><td />
                  <td>{inr(input.overheads.reduce((t, o) => t + o.earlier, 0))}</td>
                  <td>{inr(totalOverhead(input.overheads))}</td><td />
                </tr>
              </tbody>
            </table>
          </div>
          <button className={styles.add} onClick={() => patch({ overheads: [...input.overheads, { name: 'New expense', category: 'Admin', earlier: 0, revised: 0 }] })}>
            + Add expense
          </button>
        </section>
      </div>

      <Card title="Price bands" aside={`${skuTotal} SKUs`}>
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr><th>Band</th><th>SKUs</th><th>Avg price</th><th>Gross margin %</th><th>Net revenue</th><th>Weaver cost</th><th>Gross profit</th><th>CM1</th><th>CM2 (new)</th><th>CM2 %</th><th /></tr>
            </thead>
            <tbody>
              {input.bands.map((b, i) => (
                <tr key={i}>
                  <td><Text value={b.label} onChange={(v) => setBand(i, { label: v })} /></td>
                  <td><Num value={b.skus} width={60} onChange={(v) => setBand(i, { skus: v })} /></td>
                  <td><Num value={b.avgPrice} step={500} onChange={(v) => setBand(i, { avgPrice: v })} /></td>
                  <td><Num value={b.grossMargin} percent step={1} width={70} onChange={(v) => setBand(i, { grossMargin: v })} /></td>
                  <td>{inr(bands[i].netRevenue)}</td><td>{inr(bands[i].weaverCost)}</td><td>{inr(bands[i].grossProfit)}</td>
                  <td>{inr(bands[i].cm1)}</td>
                  <td className={bands[i].cm2New < 0 ? styles.neg : undefined}>{inr(bands[i].cm2New)}</td>
                  <td>{pct(bands[i].cm2Pct)}</td>
                  <td><Del label={`Remove band ${b.label}`} onClick={() => setInput(removeBand(input, i))} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className={styles.add} onClick={() => setInput(addBand(input, { label: 'New band', skus: 0, avgPrice: 10000, grossMargin: 0.3 }))}>
          + Add price band
        </button>
      </Card>

      <Card title="Sales mix and orders" aside={badMixes ? `${badMixes} month(s) do not add to 100%` : 'All months add to 100%'}>
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Month</th>
                {input.bands.map((b, i) => <th key={i}>{b.label} %</th>)}
                <th>Mix total</th><th>Repeat share %</th><th>Orders</th><th />
              </tr>
            </thead>
            <tbody>
              {input.months.map((m, i) => (
                <tr key={i}>
                  <td><Text value={m.month} width={100} onChange={(v) => setMonth(i, { month: v })} /></td>
                  {m.mix.map((w, b) => (
                    <td key={b}><Num value={w} percent step={1} width={64} onChange={(v) => setMix(i, b, v)} /></td>
                  ))}
                  <td className={mixOk(m) ? styles.ok : styles.neg}>{pct(mixTotal(m))}</td>
                  <td><Num value={m.repeatShare} percent step={1} width={64} onChange={(v) => setMonth(i, { repeatShare: v })} /></td>
                  <td><Num value={m.orders} width={64} onChange={(v) => setMonth(i, { orders: v })} /></td>
                  <td><Del label={`Remove ${m.month}`} onClick={() => setInput(removeMonth(input, i))} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className={styles.add} onClick={() => setInput(addMonth(input))}>+ Add month</button>
      </Card>

      <Card title="Monthly P&L">
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead><tr><th>Month</th><th>Orders</th><th>ASP</th>{PL_COLS.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.month}</td><td>{r.orders}</td><td>{inr(r.asp)}</td>
                  {PL_COLS.map(([h, f]) => (
                    <td key={h} className={(h === 'Net profit' || h === 'PBT' || h === 'EBITDA') && r.netProfit < 0 ? styles.neg : undefined}>{f(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Break-even by monthly orders" aside="Uses Month 1 contribution per order">
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead><tr><th>Orders / month</th><th>Contribution / order</th><th>Fixed costs</th><th>PBT</th><th>Net profit</th><th /></tr></thead>
            <tbody>
              {input.breakEvenOrders.map((n, i) => {
                const b = breakEvenAt(input, rows, n);
                return (
                  <tr key={i}>
                    <td><Num value={n} width={70} onChange={(v) => setBreakEven(i, v)} /></td>
                    <td>{inr(b.perOrder)}</td><td>{inr(b.fixed)}</td><td>{inr(b.pbt)}</td>
                    <td className={b.netProfit < 0 ? styles.neg : undefined}>{inr(b.netProfit)}</td>
                    <td><Del label="Remove row" onClick={() => patch({ breakEvenOrders: input.breakEvenOrders.filter((_, j) => j !== i) })} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button className={styles.add} onClick={() => patch({ breakEvenOrders: [...input.breakEvenOrders, 200] })}>+ Add row</button>
      </Card>
    </AdminLayout>
  );
}
