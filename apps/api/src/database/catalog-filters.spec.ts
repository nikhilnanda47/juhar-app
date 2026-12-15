// The shop's filters against a REAL Postgres (ProductsService.findAll): several fabrics / weaves / colours at once, and the
// "in stock only" switch, which compares two columns in SQL and so cannot be tested with a fake database.
// Skipped unless DB_TESTS=1 (CI runs it):
//   (cd apps/api && npx prisma migrate deploy && DB_TESTS=1 npm test -- catalog-filters)
// The test creates its own category and products and deletes them afterwards.
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import { ProductSortBy } from '@juhar/shared';
import { testMedia } from '../modules/media/test-media';
import { ProductsService } from '../modules/products/products.service';

const describeDb = process.env.DB_TESTS === '1' ? describe : describe.skip;

describeDb('catalog filters (real Postgres)', () => {
  const prisma = new PrismaClient();
  const service = new ProductsService(prisma as any, testMedia());
  const tag = randomUUID().replace(/-/g, '').slice(0, 10);
  let categoryId = '';
  const byName: Record<string, string> = {}; // product name -> id

  type V = { color: string; price: number; onHand: number; reserved?: number; unavailable?: number; active?: boolean; noInventory?: boolean };
  const products: { name: string; fabric: string | null; weave: string | null; variants: V[] }[] = [
    { name: 'silk-maroon', fabric: 'Pure Silk', weave: 'Bomkai', variants: [{ color: 'Maroon', price: 500000, onHand: 3 }] },
    { name: 'silk-blue-sold-out', fabric: 'Pure Silk', weave: 'Bomkai', variants: [{ color: 'Blue', price: 450000, onHand: 2, reserved: 2 }] },
    { name: 'cotton-red', fabric: 'Cotton', weave: 'Pasapalli', variants: [{ color: 'Red', price: 200000, onHand: 5 }] },
    { name: 'cotton-green-unavailable', fabric: 'cotton', weave: 'Pasapalli', variants: [{ color: 'Green', price: 210000, onHand: 4, unavailable: 4 }] },
    { name: 'tussar-two-colours', fabric: 'Tussar Silk', weave: 'Khandua', variants: [
      { color: 'Maroon', price: 800000, onHand: 0 }, // out of stock
      { color: 'Gold', price: 900000, onHand: 6 }, // in stock
    ] },
    { name: 'blend-inactive-stock', fabric: 'Silk-Cotton Blend', weave: null, variants: [{ color: 'Maroon', price: 300000, onHand: 9, active: false }, { color: 'Navy', price: 310000, onHand: 0 }] },
    { name: 'no-inventory-row', fabric: 'Pure Silk', weave: 'Khandua', variants: [{ color: 'Pink', price: 600000, onHand: 0, noInventory: true }] },
  ];

  beforeAll(async () => {
    const category = await prisma.category.create({ data: { slug: `filters-${tag}`, name: 'Filters test' } });
    categoryId = category.id;
    for (const [i, p] of products.entries()) {
      const product = await prisma.product.create({
        data: { slug: `f-${tag}-${i}`, title: `Filter ${p.name}`, categoryId, publishStatus: 'published', fabric: p.fabric, weaveMethod: p.weave },
      });
      byName[p.name] = product.id;
      for (const [j, v] of p.variants.entries()) {
        const variant = await prisma.productVariant.create({
          data: { productId: product.id, sku: `F-${tag}-${i}-${j}`, color: v.color, pricePaise: v.price, active: v.active ?? true },
        });
        if (!v.noInventory) {
          await prisma.inventory.create({ data: { variantId: variant.id, onHand: v.onHand, reserved: v.reserved ?? 0, unavailable: v.unavailable ?? 0 } });
        }
      }
    }
  });

  afterAll(async () => {
    const found = await prisma.product.findMany({ where: { categoryId }, select: { id: true } });
    const ids = found.map((p) => p.id);
    const variants = await prisma.productVariant.findMany({ where: { productId: { in: ids } }, select: { id: true } });
    await prisma.inventory.deleteMany({ where: { variantId: { in: variants.map((v) => v.id) } } });
    await prisma.productVariant.deleteMany({ where: { productId: { in: ids } } });
    await prisma.product.deleteMany({ where: { id: { in: ids } } });
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await prisma.$disconnect();
  });

  /** The names of the products a query shows, in a fixed order. */
  async function names(query: Record<string, unknown>) {
    const page = await service.findAll({ categoryId, limit: 50, ...query } as any);
    const inverse = Object.fromEntries(Object.entries(byName).map(([n, id]) => [id, n]));
    return { shown: page.items.map((c: any) => inverse[c.id]).sort(), total: page.total };
  }

  it('shows every product with no filter', async () => {
    expect((await names({})).total).toBe(7);
  });

  describe('several values of one filter', () => {
    it('a fabric list shows sarees of any of them, whatever the letter case', async () => {
      const r = await names({ fabric: ['Cotton', 'Tussar Silk'] });
      expect(r.shown).toEqual(['cotton-green-unavailable', 'cotton-red', 'tussar-two-colours']);
      expect(r.total).toBe(3);
    });

    it('a weave list shows sarees of any of them', async () => {
      expect((await names({ weaveMethod: ['Bomkai', 'Khandua'] })).shown).toEqual(
        ['no-inventory-row', 'silk-blue-sold-out', 'silk-maroon', 'tussar-two-colours'],
      );
    });

    it('a colour list shows sarees with a variant of any of those colours', async () => {
      expect((await names({ color: ['Red', 'Gold'] })).shown).toEqual(['cotton-red', 'tussar-two-colours']);
    });

    it('different filters still narrow each other down (fabric AND colour)', async () => {
      expect((await names({ fabric: ['Pure Silk', 'Cotton'], color: ['Maroon', 'Red'] })).shown).toEqual(['cotton-red', 'silk-maroon']);
    });

    it('works together with a search (which uses OR inside)', async () => {
      const r = await names({ search: 'Filter silk', fabric: ['Pure Silk'] });
      expect(r.shown).toEqual(['silk-blue-sold-out', 'silk-maroon']);
    });

    it('a colour and a price range have to belong to the same variant', async () => {
      // Maroon exists at 5,000 (silk) and 8,000 (tussar). Between 6,000 and 9,500 only the tussar Maroon fits.
      expect((await names({ color: ['Maroon'], minPrice: 600000, maxPrice: 950000 })).shown).toEqual(['tussar-two-colours']);
      // Gold is 9,000: a 3,000-5,000 range has no Gold
      expect((await names({ color: ['Gold'], minPrice: 300000, maxPrice: 500000 })).shown).toEqual([]);
    });
  });

  describe('in stock only', () => {
    it('hides sarees with nothing left (reserved and unavailable pieces do not count)', async () => {
      const r = await names({ inStock: true });
      expect(r.shown).toEqual(['cotton-red', 'silk-maroon', 'tussar-two-colours']);
      expect(r.total).toBe(3);
    });

    it('does not count an inactive variant, or a variant with no stock record', async () => {
      const r = await names({ inStock: true });
      expect(r.shown).not.toContain('blend-inactive-stock');
      expect(r.shown).not.toContain('no-inventory-row');
    });

    it('a chosen colour has to be the one in stock (not just another colour of the saree)', async () => {
      // tussar: Maroon is sold out, Gold is in stock
      expect((await names({ inStock: true, color: ['Maroon'] })).shown).toEqual(['silk-maroon']);
      expect((await names({ inStock: true, color: ['Gold'] })).shown).toEqual(['tussar-two-colours']);
      expect((await names({ inStock: true, color: ['Blue'] })).shown).toEqual([]);
    });

    it('works with a price range and a fabric list', async () => {
      expect((await names({ inStock: true, minPrice: 400000, fabric: ['Pure Silk', 'Cotton'] })).shown).toEqual(['silk-maroon']);
    });

    it('sorts by price and pages correctly', async () => {
      const first = await service.findAll({ categoryId, inStock: true, sortBy: ProductSortBy.PRICE_ASC, limit: 2 } as any);
      expect(first.items.map((c: any) => c.id)).toEqual([byName['cotton-red'], byName['silk-maroon']]);
      expect(first.hasMore).toBe(true);
      expect(first.total).toBe(3);
      const second = await service.findAll({ categoryId, inStock: true, sortBy: ProductSortBy.PRICE_ASC, limit: 2, cursor: first.cursor } as any);
      expect(second.items.map((c: any) => c.id)).toEqual([byName['tussar-two-colours']]);
      expect(second.hasMore).toBe(false);
    });

    it('shows everything when the switch is off', async () => {
      expect((await names({ inStock: false })).total).toBe(7);
    });
  });
});
