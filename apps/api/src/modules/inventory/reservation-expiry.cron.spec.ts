import { Logger } from '@nestjs/common';
import { ReservationExpiryCron } from './reservation-expiry.cron';

const held = (id: string, variantId: string, qty: number) => ({ id, variantId, qty, status: 'held', expiresAt: new Date(0) });

function setup(expired: unknown[]) {
  const tx = {
    inventory: { update: jest.fn().mockResolvedValue({}) },
    inventoryReservation: { update: jest.fn().mockResolvedValue({}) },
    order: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
  };
  const prisma = {
    inventoryReservation: { findMany: jest.fn().mockResolvedValue(expired) },
    $transaction: jest.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  return { tx, prisma, cron: new ReservationExpiryCron(prisma as any) };
}

describe('ReservationExpiryCron', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('looks only at held reservations whose expiry time has passed', async () => {
    const { prisma, cron } = setup([]);
    await cron.handleExpiredReservations();

    const { where } = prisma.inventoryReservation.findMany.mock.calls[0][0];
    expect(where.status).toBe('held');
    expect(where.expiresAt).toEqual({ lt: expect.any(Date) });
  });

  it('leaves cash-on-delivery holds alone, so stock stays reserved until an admin acts', async () => {
    const { prisma, cron } = setup([]);
    await cron.handleExpiredReservations();

    const { where } = prisma.inventoryReservation.findMany.mock.calls[0][0];
    expect(where.OR).toEqual([{ orderId: null }, { order: { paymentMode: { not: 'cod' } } }]);
  });

  it('does nothing when nothing has expired', async () => {
    const { prisma, cron } = setup([]);
    await cron.handleExpiredReservations();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('gives the stock back and marks each reservation expired', async () => {
    const { tx, cron } = setup([held('r1', 'v1', 2), held('r2', 'v2', 1)]);
    await cron.handleExpiredReservations();

    expect(tx.inventory.update).toHaveBeenCalledWith({
      where: { variantId: 'v1' },
      data: { reserved: { decrement: 2 }, version: { increment: 1 } },
    });
    expect(tx.inventory.update).toHaveBeenCalledWith({
      where: { variantId: 'v2' },
      data: { reserved: { decrement: 1 }, version: { increment: 1 } },
    });
    expect(tx.inventoryReservation.update).toHaveBeenCalledWith({ where: { id: 'r1' }, data: { status: 'expired' } });
    expect(tx.inventoryReservation.update).toHaveBeenCalledWith({ where: { id: 'r2' }, data: { status: 'expired' } });
  });

  it('handles every reservation in its own transaction', async () => {
    const { prisma, cron } = setup([held('r1', 'v1', 1), held('r2', 'v2', 1), held('r3', 'v3', 1)]);
    await cron.handleExpiredReservations();
    expect(prisma.$transaction).toHaveBeenCalledTimes(3);
  });

  it('keeps going when one reservation fails', async () => {
    const { prisma, tx, cron } = setup([held('r1', 'v1', 1), held('r2', 'v2', 1)]);
    prisma.$transaction.mockRejectedValueOnce(new Error('boom'));

    await cron.handleExpiredReservations();

    expect(tx.inventoryReservation.update).toHaveBeenCalledTimes(1);
    expect(tx.inventoryReservation.update).toHaveBeenCalledWith({ where: { id: 'r2' }, data: { status: 'expired' } });
  });


  it('cancels an online-payment order whose time ran out unpaid, and only that kind of order', async () => {
    const { tx, cron } = setup([{ ...held('r1', 'v1', 1), orderId: 'order-1' }]);
    await cron.handleExpiredReservations();
    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-1', status: 'placed', paymentMode: 'upi', paymentStatus: { in: ['pending', 'initiated', 'failed'] } },
      data: expect.objectContaining({ status: 'cancelled', paymentStatus: 'expired', cancellationReason: 'Payment was not completed in time' }),
    });
  });

  it('does not touch any order for a hold that belongs to none (a cart hold)', async () => {
    const { tx, cron } = setup([held('r1', 'v1', 1)]);
    await cron.handleExpiredReservations();
    expect(tx.order.updateMany).not.toHaveBeenCalled();
  });
});
