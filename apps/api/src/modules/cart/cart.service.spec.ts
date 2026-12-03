// The cart count must be the number of pieces (3 sarees = 3), the same as a guest cart shows,
// so the badge does not change when a guest logs in.
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CartService } from './cart.service';
import { testMedia } from '../media/test-media';

const USER = 'user-1';
const VARIANT_1 = 'variant-1';
const VARIANT_2 = 'variant-2';
const ITEM_1 = 'item-1';

function line(id: string, quantity: number, over: Record<string, unknown> = {}) {
  return {
    id: `item-${id}`,
    quantity,
    variant: {
      id, sku: `SKU-${id}`, name: null, color: null, pricePaise: 100000, compareAtPaise: null, active: true,
      product: { id: `product-${id}`, title: `Saree ${id}`, slug: `saree-${id}`, publishStatus: 'published' },
      inventory: { onHand: 50, reserved: 0, unavailable: 0 },
      ...over,
    },
  };
}

function publishedVariant(id = VARIANT_1, over: Record<string, unknown> = {}) {
  return {
    id, sku: `SKU-${id}`, active: true,
    product: { publishStatus: 'published' },
    ...over,
  };
}

function makePrisma(overrides: Record<string, unknown> = {}) {
  return {
    cartItem: {
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn().mockResolvedValue(null),
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue({}),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    productVariant: {
      findUnique: jest.fn().mockResolvedValue(null),
    },
    ...overrides,
  };
}

const serviceWith = (items: any[]) =>
  new CartService({ cartItem: { findMany: async () => items } } as any, testMedia());

describe('CartService.getCart itemCount', () => {
  it('is 0 for an empty cart', async () => {
    expect((await serviceWith([]).getCart('u1')).itemCount).toBe(0);
  });

  it('one product with quantity 3 counts as 3, not 1', async () => {
    const cart = await serviceWith([line('a', 3)]).getCart('u1');
    expect(cart.items).toHaveLength(1);
    expect(cart.itemCount).toBe(3);
  });

  it('adds up the quantities of different products', async () => {
    const cart = await serviceWith([line('a', 2), line('b', 1), line('c', 4)]).getCart('u1');
    expect(cart.itemCount).toBe(7);
  });

  it('counts a line that is out of stock too, like the guest cart does', async () => {
    const out = line('d', 2);
    out.variant.inventory = { onHand: 0, reserved: 0, unavailable: 0 };
    expect((await serviceWith([line('a', 1), out]).getCart('u1')).itemCount).toBe(3);
  });
});

// The wishlist heart on a shop card is per saree, so a line in the bag has to say which saree it is from.
describe('CartService.getCart productId', () => {
  it('tells which saree each line belongs to', async () => {
    const cart = await serviceWith([line('a', 1), line('b', 2)]).getCart('u1');
    expect(cart.items.map((i) => i.variant.productId)).toEqual(['product-a', 'product-b']);
  });
});

describe('CartService.getCart availability', () => {
  it('marks an in-stock item as available', async () => {
    const cart = await serviceWith([line('a', 1)]).getCart(USER);
    expect(cart.items[0].isAvailable).toBe(true);
    expect(cart.items[0].availabilityWarning).toBeUndefined();
  });

  it('marks an out-of-stock item unavailable with a warning', async () => {
    const out = line('a', 1);
    out.variant.inventory = { onHand: 0, reserved: 0, unavailable: 0 };
    const cart = await serviceWith([out]).getCart(USER);
    expect(cart.items[0].isAvailable).toBe(false);
    expect(cart.items[0].availabilityWarning).toBe('Out of stock');
  });

  it('warns when quantity in cart exceeds available stock', async () => {
    const low = line('a', 5);
    low.variant.inventory = { onHand: 3, reserved: 0, unavailable: 0 };
    const cart = await serviceWith([low]).getCart(USER);
    expect(cart.items[0].isAvailable).toBe(false);
    expect(cart.items[0].availabilityWarning).toBe('Only 3 available');
  });

  it('computes the correct subtotal', async () => {
    const cart = await serviceWith([line('a', 2), line('b', 1)]).getCart(USER);
    expect(cart.subtotalPaise).toBe(300000); // 3 × 100000
  });

  it('marks an item from an unpublished product as unavailable', async () => {
    const unpublished = line('a', 1);
    (unpublished.variant.product as any).publishStatus = 'draft';
    const cart = await serviceWith([unpublished]).getCart(USER);
    expect(cart.items[0].isAvailable).toBe(false);
  });

  it('marks a retired variant as unavailable', async () => {
    const retired = line('a', 1);
    (retired.variant as any).active = false;
    const cart = await serviceWith([retired]).getCart(USER);
    expect(cart.items[0].isAvailable).toBe(false);
  });
});

describe('CartService.addItem', () => {
  it('adds a new variant to the cart', async () => {
    const prisma = makePrisma();
    prisma.productVariant.findUnique.mockResolvedValue(publishedVariant());
    prisma.cartItem.findMany.mockResolvedValue([]);
    const service = new CartService(prisma as any, testMedia());

    await service.addItem(USER, { variantId: VARIANT_1, quantity: 1 });

    expect(prisma.cartItem.create).toHaveBeenCalledWith({
      data: { userId: USER, variantId: VARIANT_1, quantity: 1 },
    });
  });

  it('increments quantity when the variant is already in the cart', async () => {
    const prisma = makePrisma();
    prisma.productVariant.findUnique.mockResolvedValue(publishedVariant());
    prisma.cartItem.findUnique.mockResolvedValue({ id: ITEM_1, quantity: 2 });
    prisma.cartItem.findMany.mockResolvedValue([]);
    const service = new CartService(prisma as any, testMedia());

    await service.addItem(USER, { variantId: VARIANT_1, quantity: 1 });

    expect(prisma.cartItem.update).toHaveBeenCalledWith({
      where: { id: ITEM_1 },
      data: { quantity: 3 },
    });
    expect(prisma.cartItem.create).not.toHaveBeenCalled();
  });

  it('throws 404 when the variant does not exist', async () => {
    const prisma = makePrisma();
    prisma.productVariant.findUnique.mockResolvedValue(null);
    const service = new CartService(prisma as any, testMedia());

    await expect(service.addItem(USER, { variantId: VARIANT_1, quantity: 1 })).rejects.toThrow(NotFoundException);
    expect(prisma.cartItem.create).not.toHaveBeenCalled();
  });

  it('throws 404 for a retired (inactive) variant', async () => {
    const prisma = makePrisma();
    prisma.productVariant.findUnique.mockResolvedValue(publishedVariant(VARIANT_1, { active: false }));
    const service = new CartService(prisma as any, testMedia());

    await expect(service.addItem(USER, { variantId: VARIANT_1, quantity: 1 })).rejects.toThrow(NotFoundException);
  });

  it('throws 400 for a variant of an unpublished product', async () => {
    const prisma = makePrisma();
    prisma.productVariant.findUnique.mockResolvedValue(publishedVariant(VARIANT_1, { product: { publishStatus: 'draft' } }));
    const service = new CartService(prisma as any, testMedia());

    await expect(service.addItem(USER, { variantId: VARIANT_1, quantity: 1 })).rejects.toThrow(BadRequestException);
  });

  it('throws 400 when adding would exceed the per-variant quantity limit', async () => {
    const prisma = makePrisma();
    prisma.productVariant.findUnique.mockResolvedValue(publishedVariant());
    prisma.cartItem.findUnique.mockResolvedValue({ id: ITEM_1, quantity: 10 });
    const service = new CartService(prisma as any, testMedia());

    // 10 existing + 1 more = 11, which exceeds CART.MAX_QUANTITY_PER_VARIANT (10)
    await expect(service.addItem(USER, { variantId: VARIANT_1, quantity: 1 })).rejects.toThrow(BadRequestException);
    expect(prisma.cartItem.update).not.toHaveBeenCalled();
  });
});

describe('CartService.updateItem', () => {
  it('updates the quantity of a cart item', async () => {
    const prisma = makePrisma();
    prisma.cartItem.findFirst.mockResolvedValue({ id: ITEM_1, userId: USER, variantId: VARIANT_1, quantity: 2 });
    prisma.cartItem.findMany.mockResolvedValue([]);
    const service = new CartService(prisma as any, testMedia());

    await service.updateItem(USER, ITEM_1, { quantity: 3 });

    expect(prisma.cartItem.update).toHaveBeenCalledWith({ where: { id: ITEM_1 }, data: { quantity: 3 } });
  });

  it('removes the item when quantity is set to 0', async () => {
    const prisma = makePrisma();
    prisma.cartItem.findFirst.mockResolvedValue({ id: ITEM_1, userId: USER });
    prisma.cartItem.findMany.mockResolvedValue([]);
    const service = new CartService(prisma as any, testMedia());

    await service.updateItem(USER, ITEM_1, { quantity: 0 });

    expect(prisma.cartItem.delete).toHaveBeenCalledWith({ where: { id: ITEM_1 } });
    expect(prisma.cartItem.update).not.toHaveBeenCalled();
  });

  it('throws 404 when the item does not belong to this user', async () => {
    const prisma = makePrisma();
    prisma.cartItem.findFirst.mockResolvedValue(null);
    const service = new CartService(prisma as any, testMedia());

    await expect(service.updateItem(USER, ITEM_1, { quantity: 2 })).rejects.toThrow(NotFoundException);
    expect(prisma.cartItem.update).not.toHaveBeenCalled();
  });
});

describe('CartService.removeItem', () => {
  it('removes a cart item', async () => {
    const prisma = makePrisma();
    prisma.cartItem.findFirst.mockResolvedValue({ id: ITEM_1, userId: USER });
    prisma.cartItem.findMany.mockResolvedValue([]);
    const service = new CartService(prisma as any, testMedia());

    await service.removeItem(USER, ITEM_1);

    expect(prisma.cartItem.delete).toHaveBeenCalledWith({ where: { id: ITEM_1 } });
  });

  it('throws 404 when the item does not belong to this user', async () => {
    const prisma = makePrisma();
    prisma.cartItem.findFirst.mockResolvedValue(null);
    const service = new CartService(prisma as any, testMedia());

    await expect(service.removeItem(USER, ITEM_1)).rejects.toThrow(NotFoundException);
    expect(prisma.cartItem.delete).not.toHaveBeenCalled();
  });

  it('only removes the item that belongs to this user (never another user\'s)', async () => {
    const prisma = makePrisma();
    prisma.cartItem.findFirst.mockResolvedValue({ id: ITEM_1, userId: USER });
    prisma.cartItem.findMany.mockResolvedValue([]);
    const service = new CartService(prisma as any, testMedia());

    await service.removeItem(USER, ITEM_1);

    const findCall = prisma.cartItem.findFirst.mock.calls[0][0];
    expect(findCall.where).toMatchObject({ id: ITEM_1, userId: USER });
  });
});

describe('CartService.clearCart', () => {
  it('deletes all items for the user', async () => {
    const prisma = makePrisma();
    const service = new CartService(prisma as any, testMedia());

    await service.clearCart(USER);

    expect(prisma.cartItem.deleteMany).toHaveBeenCalledWith({ where: { userId: USER } });
  });

  it('does not touch another user\'s cart', async () => {
    const prisma = makePrisma();
    const service = new CartService(prisma as any, testMedia());

    await service.clearCart(USER);

    expect(prisma.cartItem.deleteMany.mock.calls[0][0].where.userId).toBe(USER);
  });
});
