import { buildFaq, deliveryChargeAnswer, faqStructuredData } from './faq';
import { LEGAL } from './legal';

describe('deliveryChargeAnswer', () => {
  it('quotes the rule the API published', () => {
    const text = deliveryChargeAnswer({ flatPaise: 9900, freeAbovePaise: 500000 });
    expect(text).toContain('₹99');
    expect(text).toContain('₹5,000');
  });
  it('quotes only the flat charge when nothing is free', () => {
    const text = deliveryChargeAnswer({ flatPaise: 9900, freeAbovePaise: 0 });
    expect(text).toContain('₹99');
    expect(text).not.toContain('free');
  });
  it('does not name an amount when the rule is unknown or delivery is always free', () => {
    for (const rule of [null, { flatPaise: 0, freeAbovePaise: 0 }]) {
      const text = deliveryChargeAnswer(rule);
      expect(text).not.toMatch(/₹/);
      expect(text).toContain('shown in your cart');
    }
  });
});

describe('buildFaq', () => {
  const groups = buildFaq({ flatPaise: 9900, freeAbovePaise: 500000 });
  const all = groups.flatMap((g) => g.items);

  it('has no empty question or answer, and no question twice', () => {
    for (const i of all) { expect(i.q.trim()).not.toBe(''); expect(i.a.trim()).not.toBe(''); }
    expect(new Set(all.map((i) => i.q)).size).toBe(all.length);
  });
  it('states the return window from the legal facts, so the two cannot disagree', () => {
    const ret = all.find((i) => i.q === 'Can I return a saree?');
    expect(ret?.a).toContain(`${LEGAL.returnDays} days`);
    expect(ret?.a).toContain(LEGAL.email);
  });
  it('links only to pages that exist', () => {
    for (const i of all) if (i.more) expect(['/terms', '/privacy', '/data-deletion']).toContain(i.more.href);
  });
  it('publishes every question as structured data', () => {
    const data = faqStructuredData(groups);
    expect(data['@type']).toBe('FAQPage');
    expect(data.mainEntity).toHaveLength(all.length);
  });
});
