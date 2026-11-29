import type { ModelInput } from './model';

// Starting values: the "Revised" case in JUHAR_Financial_Model.xlsx. Accounting/GST is ₹0 on purpose.
export const DEFAULT_INPUT: ModelInput = {
  catalogueSize: 150,
  minAppPrice: 4000,
  breakEvenOrders: [10, 20, 25, 30, 40, 50, 75, 100, 150],
  assumptions: {
    gst: 0.05, packaging: 50, forwardDelivery: 100, gatewayPct: 0.02, returnPct: 0.015, damagePct: 0.005,
    cac: 250, repeatOrderCost: 50, taxRate: 0.25, monthlyInterest: 0, monthlyDepreciation: 0,
  },
  overheads: [
    ['App maintenance', 'Technology', 5000, 1200], ['Website maintenance', 'Technology', 3000, 1700],
    ['Hosting/database/storage', 'Technology', 2500, 3000], ['Domain/email/security', 'Technology', 500, 200],
    ['OTP/SMS/WhatsApp', 'Technology', 1000, 500], ['Software subscriptions', 'Technology', 1000, 300],
    ['Operations and support', 'People', 15000, 5000], ['Organic content', 'Branding', 3000, 3000],
    ['Celebrity/influencer gifting', 'Branding', 3000, 3000], ['Brand awareness', 'Branding', 2000, 2000],
    ['New photoshoots', 'Catalogue', 3000, 3000], ['Editing', 'Catalogue', 2000, 2000],
    ['Accounting/GST', 'Admin', 2000, 0], ['Electricity/internet', 'Admin', 1000, 0],
    ['Business travel', 'Admin', 2000, 0], ['Miscellaneous', 'Admin', 2000, 0],
  ].map(([name, category, earlier, revised]) => ({ name, category, earlier, revised }) as ModelInput['overheads'][number]),
  bands: [
    { label: '₹4,000–6,999', skus: 25, avgPrice: 5500, grossMargin: 0.28 },
    { label: '₹7,000–9,999', skus: 45, avgPrice: 8500, grossMargin: 0.3 },
    { label: '₹10,000–11,999', skus: 40, avgPrice: 11000, grossMargin: 0.3 },
    { label: '₹12,000–14,999', skus: 25, avgPrice: 13500, grossMargin: 0.3 },
    { label: '₹15,000–24,999', skus: 10, avgPrice: 20000, grossMargin: 0.3 },
    { label: '₹25,000–49,999', skus: 3, avgPrice: 35000, grossMargin: 0.25 },
    { label: '₹50,000+', skus: 2, avgPrice: 60000, grossMargin: 0.2 },
  ],
  months: [
    ['Apr 2027', [0.65, 0.3, 0.05, 0, 0, 0, 0], 0, 20], ['May 2027', [0.6, 0.3, 0.08, 0.02, 0, 0, 0], 0.02, 25],
    ['Jun 2027', [0.5, 0.35, 0.1, 0.05, 0, 0, 0], 0.05, 30], ['Jul 2027', [0.45, 0.35, 0.13, 0.05, 0.02, 0, 0], 0.1, 35],
    ['Aug 2027', [0.45, 0.35, 0.13, 0.05, 0.02, 0, 0], 0.1, 40], ['Sep 2027', [0.45, 0.35, 0.13, 0.05, 0.02, 0, 0], 0.1, 45],
    ['Oct 2027', [0.35, 0.35, 0.17, 0.09, 0.04, 0, 0], 0.15, 50], ['Nov 2027', [0.35, 0.35, 0.17, 0.09, 0.04, 0, 0], 0.15, 60],
    ['Dec 2027', [0.35, 0.35, 0.17, 0.09, 0.04, 0, 0], 0.15, 70], ['Jan 2028', [0.3, 0.35, 0.2, 0.1, 0.05, 0, 0], 0.2, 75],
    ['Feb 2028', [0.3, 0.35, 0.2, 0.1, 0.05, 0, 0], 0.2, 80], ['Mar 2028', [0.3, 0.35, 0.2, 0.1, 0.05, 0, 0], 0.2, 85],
  ].map(([month, mix, repeatShare, orders]) => ({ month, mix, repeatShare, orders }) as ModelInput['months'][number]),
};
