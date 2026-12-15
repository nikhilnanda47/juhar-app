import { OrdersService } from './orders.service';
import { testMedia } from '../media/test-media';

// The customer's order page says who cancelled a cancelled order, and gives each item its colour's id (for "Buy Again").
const order = (status: string) => ({
  id: 'o1', publicNumber: 'JUH-1', status, paymentMode: 'cod', paymentStatus: 'cod_pending',
  subtotalPaise: 100000, shippingPaise: 0, taxPaise: 0, discountPaise: 0, totalPaise: 100000, notes: null,
  cancellationReason: 'Changed my mind', addressSnapshot: {}, createdAt: new Date(), confirmedAt: null, dispatchedAt: null,
  shippedAt: null, deliveredAt: null, cancelledAt: new Date(),
  items: [{ id: 'i1', variantId: 'var-red', productTitle: 'Red saree', variantName: null, sku: 'R', qty: 1, unitPricePaise: 100000, totalPaise: 100000, variant: { product: { slug: 'red' } } }],
  shipments: [],
});

function setup(status: string, shopEntry: boolean) {
  const findFirstAudit = jest.fn(async () => (shopEntry ? { id: 'a1' } : null));
  const prisma = { order: { findFirst: async () => order(status) }, auditEvent: { findFirst: findFirstAudit } };
  return { service: new OrdersService(prisma as any, {} as any, testMedia()), findFirstAudit };
}

describe('OrdersService.findMyOrder: who cancelled', () => {
  it('says the customer when the shop wrote no cancellation entry', async () => {
    const detail: any = await setup('cancelled', false).service.findMyOrder('u1', 'o1');
    expect(detail.cancelledBy).toBe('customer');
  });

  it('says the shop when it wrote a cancellation entry, looking only at cancellations by an admin', async () => {
    const { service, findFirstAudit } = setup('cancelled', true);
    const detail: any = await service.findMyOrder('u1', 'o1');
    expect(detail.cancelledBy).toBe('shop');
    expect((findFirstAudit.mock.calls[0] as any[])[0].where).toMatchObject({
      entityId: 'o1', actorType: 'admin', afterState: { path: ['status'], equals: 'cancelled' },
    });
  });

  it('says nothing for an order that is not cancelled, and does not look', async () => {
    const { service, findFirstAudit } = setup('placed', false);
    const detail: any = await service.findMyOrder('u1', 'o1');
    expect(detail.cancelledBy).toBeNull();
    expect(findFirstAudit).not.toHaveBeenCalled();
  });

  it('gives each item the id of its colour', async () => {
    const detail: any = await setup('placed', false).service.findMyOrder('u1', 'o1');
    expect(detail.items[0].variantId).toBe('var-red');
  });
});
