'use client';

import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../services/api';
import { DEFAULT_INPUT } from '../../lib/finance/defaults';
import { breakEvenAt, bandResults, monthlyPL, summary, totalOverhead, type ModelInput } from '../../lib/finance/model';
import styles from './finance.module.css';

const STORE_KEY = 'juhar_finance_model_v1';
const inr = (n: number) => `${n < 0 ? '−' : ''}₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`;
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

function load(): ModelInput {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw) as ModelInput;
  } catch { /* fall back to defaults */ }
  return DEFAULT_INPUT;
}

function Num({ value, onChange, step = 1, width = 90 }: { value: number; onChange: (v: number) => void; step?: number; width?: number }) {
  return (
    <input
      className={styles.num}
      style={{ width }}
      type="number"
      step={step}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
    />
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

  const setA = (k: keyof ModelInput['assumptions'], v: number) => setInput({ ...input, assumptions: { ...a, [k]: v } });
  const setMonth = (i: number, orders: number) =>
    setInput({ ...input, months: input.months.map((m, j) => (j === i ? { ...m, orders } : m)) });
  const setOverhead = (i: number, revised: number) =>
    setInput({ ...input, overheads: input.overheads.map((o, j) => (j === i ? { ...o, revised } : o)) });
  const setBand = (i: number, k: 'avgPrice' | 'grossMargin', v: number) =>
    setInput({ ...input, bands: input.bands.map((b, j) => (j === i ? { ...b, [k]: v } : b)) });

  const reset = (
    <button className={styles.reset} onClick={() => { if (confirm('Reset every input to the original model?')) setInput(DEFAULT_INPUT); }}>
      Reset to original
    </button>
  );

  if (allowed === false) {
    return (
      <AdminLayout title="Finance">
        <div className={styles.card}>The finance model is only visible to owners.</div>
      </AdminLayout>
    );
  }
  if (allowed === null) return <AdminLayout title="Finance"><div className={styles.card}>Loading…</div></AdminLayout>;

  const cards: [string, string, string][] = [
    ['Monthly cash overhead', inr(s.monthlyOverhead), ''],
    ['Month 1 contribution / order', inr(s.month1ContributionPerOrder), `ASP ${inr(s.month1Asp)}`],
    ['Month 1 break-even', s.month1BreakEven === null ? 'N/A' : `${s.month1BreakEven} orders`, ''],
    ['Year 1 billing', inr(s.yearBilling), ''],
    ['Year 1 net profit', inr(s.yearNetProfit), ''],
  ];

  const plCols: [string, (r: ReturnType<typeof monthlyPL>[number]) => string][] = [
    ['Billing', (r) => inr(r.billing)], ['Net revenue', (r) => inr(r.netRevenue)], ['COGS', (r) => inr(r.cogs)],
    ['Gross profit', (r) => inr(r.grossProfit)], ['Fulfilment', (r) => inr(r.fulfilment)], ['CM1', (r) => inr(r.cm1)],
    ['Marketing', (r) => inr(r.marketing)], ['CM2', (r) => inr(r.cm2)], ['Overhead', (r) => inr(r.overhead)],
    ['EBITDA', (r) => inr(r.ebitda)], ['Tax', (r) => inr(r.tax)], ['Net profit', (r) => inr(r.netProfit)],
    ['Net margin', (r) => pct(r.netMargin)], ['Break-even orders', (r) => (r.breakEvenUnits === null ? 'N/A' : String(r.breakEvenUnits))],
  ];

  return (
    <AdminLayout title="Finance" subtitle="Plan model · Apr 2027 – Mar 2028" actions={reset}>
      <p className={styles.note}>
        Edits are saved in this browser only and are not shared with the team yet. Figures match JUHAR_Financial_Model.xlsx.
      </p>

      <div className={styles.cards}>
        {cards.map(([label, value, hint]) => (
          <div key={label} className={styles.stat}>
            <div className={styles.statLabel}>{label}</div>
            <div className={styles.statValue}>{value}</div>
            {hint && <div className={styles.statHint}>{hint}</div>}
          </div>
        ))}
      </div>

      <div className={styles.grid2}>
        <section className={styles.card}>
          <h2>Assumptions</h2>
          {([
            ['GST', 'gst', 0.01], ['Packaging / order (₹)', 'packaging', 5], ['Ekart delivery (₹)', 'forwardDelivery', 5],
            ['Payment gateway', 'gatewayPct', 0.005], ['Return / RTO provision', 'returnPct', 0.005], ['Unrecovered damage', 'damagePct', 0.005],
            ['New customer CAC (₹)', 'cac', 10], ['Repeat order cost (₹)', 'repeatOrderCost', 10], ['Income tax', 'taxRate', 0.01],
            ['Monthly interest (₹)', 'monthlyInterest', 100], ['Monthly depreciation (₹)', 'monthlyDepreciation', 100],
          ] as [string, keyof ModelInput['assumptions'], number][]).map(([label, key, step]) => (
            <label key={key} className={styles.row}>
              <span>{label}</span>
              <Num value={a[key]} step={step} onChange={(v) => setA(key, v)} />
            </label>
          ))}
        </section>

        <section className={styles.card}>
          <h2>Overheads (₹/month) <span className={styles.total}>{inr(totalOverhead(input.overheads))}</span></h2>
          {input.overheads.map((o, i) => (
            <label key={o.name} className={styles.row}>
              <span>{o.name} <em>{o.category}</em></span>
              <Num value={o.revised} step={100} onChange={(v) => setOverhead(i, v)} />
            </label>
          ))}
        </section>
      </div>

      <section className={styles.card}>
        <h2>Price bands</h2>
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead><tr><th>Band</th><th>SKUs</th><th>Avg price</th><th>Gross margin</th><th>Gross profit</th><th>CM1</th><th>CM2 (new)</th><th>CM2 %</th></tr></thead>
            <tbody>
              {input.bands.map((b, i) => (
                <tr key={b.label}>
                  <td>{b.label}</td><td>{b.skus}</td>
                  <td><Num value={b.avgPrice} step={500} onChange={(v) => setBand(i, 'avgPrice', v)} /></td>
                  <td><Num value={b.grossMargin} step={0.01} width={70} onChange={(v) => setBand(i, 'grossMargin', v)} /></td>
                  <td>{inr(bands[i].grossProfit)}</td><td>{inr(bands[i].cm1)}</td><td>{inr(bands[i].cm2New)}</td><td>{pct(bands[i].cm2Pct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.card}>
        <h2>Monthly P&amp;L</h2>
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr><th>Month</th><th>Orders</th><th>ASP</th>{plCols.map(([h]) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.month}>
                  <td>{r.month}</td>
                  <td><Num value={input.months[i].orders} width={60} onChange={(v) => setMonth(i, v)} /></td>
                  <td>{inr(r.asp)}</td>
                  {plCols.map(([h, f]) => (
                    <td key={h} className={h === 'Net profit' && r.netProfit < 0 ? styles.neg : undefined}>{f(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.card}>
        <h2>Break-even by monthly orders <span className={styles.total}>uses Month 1 mix</span></h2>
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead><tr><th>Orders / month</th><th>Contribution / order</th><th>Fixed costs</th><th>PBT</th><th>Net profit</th></tr></thead>
            <tbody>
              {[10, 20, 25, 30, 40, 50, 75, 100, 150].map((n) => {
                const b = breakEvenAt(input, rows, n);
                return (
                  <tr key={n}>
                    <td>{n}</td><td>{inr(b.perOrder)}</td><td>{inr(b.fixed)}</td><td>{inr(b.pbt)}</td>
                    <td className={b.netProfit < 0 ? styles.neg : undefined}>{inr(b.netProfit)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
}
