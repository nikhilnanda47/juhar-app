import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ReviewsService } from './reviews.service';
import { PrismaService } from '../../prisma/prisma.service';

const USER_A = 'aaaaaaaa-0000-0000-0000-000000000001';
const USER_B = 'bbbbbbbb-0000-0000-0000-000000000002';
const PRODUCT_ID = 'pppppppp-0000-0000-0000-000000000003';
const ORDER_ID = 'oooooooo-0000-0000-0000-000000000004';
const REVIEW_ID = 'rrrrrrrr-0000-0000-0000-000000000005';
const SLUG = 'kantha-silk-saree';

const duplicateError = () =>
  new Prisma.PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002', clientVersion: 'test' });

function publishedProduct(overrides: Record<string, unknown> = {}) {
  return { id: PRODUCT_ID, publishStatus: 'published', ...overrides };
}

function makeReview(overrides: Record<string, unknown> = {}) {
  return {
    id: REVIEW_ID, productId: PRODUCT_ID, userId: USER_A, orderId: ORDER_ID,
    rating: 4, title: 'Great saree', body: 'Beautiful weave, fast delivery.',
    status: 'published', createdAt: new Date('2026-12-01T10:00:00Z'),
    updatedAt: new Date('2026-12-01T10:00:00Z'),
    user: { name: 'Alice' },
    ...overrides,
  };
}

function makePrisma() {
  return {
    product: { findUnique: jest.fn() },
    orderItem: { findFirst: jest.fn() },
    review: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      groupBy: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
  };
}

describe('ReviewsService', () => {
  let service: ReviewsService;
  let prisma: ReturnType<typeof makePrisma>;

  beforeEach(async () => {
    prisma = makePrisma();
    const module: TestingModule = await Test.createTestingModule({
      providers: [ReviewsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(ReviewsService);
  });

  // ─────────────────────────────────────────────────────────────
  // create
  // ─────────────────────────────────────────────────────────────
  describe('create', () => {
    it('creates a review when the customer has a delivered order for this product', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.orderItem.findFirst.mockResolvedValue({ orderId: ORDER_ID });
      prisma.review.create.mockResolvedValue(makeReview());

      const result = await service.create(USER_A, SLUG, { rating: 4, title: 'Great saree', body: 'Beautiful.' });

      expect(prisma.review.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ productId: PRODUCT_ID, userId: USER_A, orderId: ORDER_ID, rating: 4 }),
        }),
      );
      expect(result).toMatchObject({ rating: 4 });
    });

    it('throws 403 MUST_PURCHASE_BEFORE_REVIEWING when the user has no delivered order', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.orderItem.findFirst.mockResolvedValue(null);

      await expect(service.create(USER_A, SLUG, { rating: 5 })).rejects.toThrow(ForbiddenException);
      expect(prisma.review.create).not.toHaveBeenCalled();
    });

    it('throws 404 when the product slug does not exist', async () => {
      prisma.product.findUnique.mockResolvedValue(null);

      await expect(service.create(USER_A, SLUG, { rating: 5 })).rejects.toThrow(NotFoundException);
      expect(prisma.orderItem.findFirst).not.toHaveBeenCalled();
    });

    it('throws 404 for a draft product (not revealing unpublished slugs)', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct({ publishStatus: 'draft' }));

      await expect(service.create(USER_A, SLUG, { rating: 3 })).rejects.toThrow(NotFoundException);
    });

    it('throws 409 ALREADY_REVIEWED when the customer reviews a second time', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.orderItem.findFirst.mockResolvedValue({ orderId: ORDER_ID });
      prisma.review.create.mockRejectedValue(duplicateError());

      await expect(service.create(USER_A, SLUG, { rating: 5 })).rejects.toThrow(ConflictException);
    });

    it('does not swallow non-duplicate database errors on create', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.orderItem.findFirst.mockResolvedValue({ orderId: ORDER_ID });
      prisma.review.create.mockRejectedValue(new Error('connection lost'));

      await expect(service.create(USER_A, SLUG, { rating: 5 })).rejects.toThrow('connection lost');
    });

    it('stores the review without title or body when only rating is given', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.orderItem.findFirst.mockResolvedValue({ orderId: ORDER_ID });
      prisma.review.create.mockResolvedValue(makeReview({ title: undefined, body: undefined }));

      await service.create(USER_A, SLUG, { rating: 2 });

      expect(prisma.review.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ rating: 2 }) }),
      );
    });
  });

  // ─────────────────────────────────────────────────────────────
  // list
  // ─────────────────────────────────────────────────────────────
  describe('list', () => {
    it('returns a page of published reviews with reviewer name and verified flag', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findMany.mockResolvedValue([makeReview()]);

      const page = await service.list(SLUG);

      expect(page.items).toHaveLength(1);
      expect(page.items[0]).toMatchObject({ rating: 4, reviewer: 'Alice', verified: true });
      expect(page.hasMore).toBe(false);
    });

    it('shows "Customer" when the reviewer has no name set', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findMany.mockResolvedValue([makeReview({ user: { name: null } })]);

      const page = await service.list(SLUG);

      expect(page.items[0].reviewer).toBe('Customer');
    });

    it('marks a review as not verified when it has no orderId', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findMany.mockResolvedValue([makeReview({ orderId: null })]);

      const page = await service.list(SLUG);

      expect(page.items[0].verified).toBe(false);
    });

    it('sets hasMore=true and returns a nextCursor when more pages exist', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      // 11 items → one more than PAGE_SIZE(10), so hasMore should be true
      const eleven = Array.from({ length: 11 }, (_, i) =>
        makeReview({ id: `r${i}`, createdAt: new Date(2026, 11, i + 1) }),
      );
      prisma.review.findMany.mockResolvedValue(eleven);

      const page = await service.list(SLUG);

      expect(page.items).toHaveLength(10);
      expect(page.hasMore).toBe(true);
      expect(page.nextCursor).not.toBeNull();
    });

    it('passes the cursor as a createdAt filter for the next page', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findMany.mockResolvedValue([]);
      const cursorDate = '2026-12-05T00:00:00.000Z';

      await service.list(SLUG, cursorDate);

      expect(prisma.review.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ createdAt: { lt: new Date(cursorDate) } }),
        }),
      );
    });

    it('rejects a cursor that is not a date with 400 INVALID_CURSOR instead of a server error', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());

      await expect(service.list(SLUG, 'not-a-date')).rejects.toThrow(BadRequestException);
      await expect(service.list(SLUG, 'not-a-date')).rejects.toThrow('INVALID_CURSOR');
      expect(prisma.review.findMany).not.toHaveBeenCalled();
    });

    it('returns an empty page for a product with no reviews', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findMany.mockResolvedValue([]);

      const page = await service.list(SLUG);

      expect(page.items).toHaveLength(0);
      expect(page.hasMore).toBe(false);
      expect(page.nextCursor).toBeNull();
    });

    it('throws 404 for an unknown product slug', async () => {
      prisma.product.findUnique.mockResolvedValue(null);

      await expect(service.list('no-such-slug')).rejects.toThrow(NotFoundException);
    });
  });

  // ─────────────────────────────────────────────────────────────
  // summary
  // ─────────────────────────────────────────────────────────────
  describe('summary', () => {
    it('computes average and breakdown correctly', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.groupBy.mockResolvedValue([
        { rating: 5, _count: { rating: 3 } },
        { rating: 4, _count: { rating: 2 } },
        { rating: 2, _count: { rating: 1 } },
      ]);

      const result = await service.summary(SLUG);

      // (5×3 + 4×2 + 2×1) / 6 = 25/6 ≈ 4.2
      expect(result.total).toBe(6);
      expect(result.average).toBe(4.2);
      expect(result.breakdown[5]).toBe(3);
      expect(result.breakdown[4]).toBe(2);
      expect(result.breakdown[2]).toBe(1);
      expect(result.breakdown[1]).toBe(0); // zero-filled
      expect(result.breakdown[3]).toBe(0);
    });

    it('returns null average and zero total when there are no reviews', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.groupBy.mockResolvedValue([]);

      const result = await service.summary(SLUG);

      expect(result.average).toBeNull();
      expect(result.total).toBe(0);
    });

    it('rounds the average to one decimal place', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.groupBy.mockResolvedValue([
        { rating: 5, _count: { rating: 1 } },
        { rating: 4, _count: { rating: 1 } },
        { rating: 3, _count: { rating: 1 } },
      ]);

      const result = await service.summary(SLUG);

      // (5+4+3)/3 = 4.0
      expect(result.average).toBe(4);
    });
  });

  // ─────────────────────────────────────────────────────────────
  // myReview
  // ─────────────────────────────────────────────────────────────
  describe('myReview', () => {
    it('returns the user\'s own review when it exists', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findUnique.mockResolvedValue(makeReview());

      const result = await service.myReview(USER_A, SLUG);

      expect(result.review).not.toBeNull();
      expect(result.review?.rating).toBe(4);
    });

    it('returns null when the user has not reviewed this product', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findUnique.mockResolvedValue(null);

      const result = await service.myReview(USER_A, SLUG);

      expect(result.review).toBeNull();
    });
  });

  // ─────────────────────────────────────────────────────────────
  // canReview
  // ─────────────────────────────────────────────────────────────
  describe('canReview', () => {
    it('returns true when the user has a delivered order and has not reviewed yet', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findUnique.mockResolvedValue(null);
      prisma.orderItem.findFirst.mockResolvedValue({ orderId: ORDER_ID });

      const result = await service.canReview(USER_A, SLUG);

      expect(result.canReview).toBe(true);
    });

    it('returns false when the user already has a review', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findUnique.mockResolvedValue(makeReview());
      prisma.orderItem.findFirst.mockResolvedValue({ orderId: ORDER_ID });

      const result = await service.canReview(USER_A, SLUG);

      expect(result.canReview).toBe(false);
    });

    it('returns false when the user has no delivered order', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findUnique.mockResolvedValue(null);
      prisma.orderItem.findFirst.mockResolvedValue(null);

      const result = await service.canReview(USER_A, SLUG);

      expect(result.canReview).toBe(false);
    });

    it('returns false immediately for an unknown product slug', async () => {
      prisma.product.findUnique.mockResolvedValue(null);

      const result = await service.canReview(USER_A, 'ghost-slug');

      expect(result.canReview).toBe(false);
      expect(prisma.review.findUnique).not.toHaveBeenCalled();
    });
  });

  // ─────────────────────────────────────────────────────────────
  // update
  // ─────────────────────────────────────────────────────────────
  describe('update', () => {
    it('updates rating, title and body for the owner', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findUnique.mockResolvedValue(makeReview());
      prisma.review.update.mockResolvedValue(makeReview({ rating: 5, title: 'Even better' }));

      const result = await service.update(USER_A, SLUG, { rating: 5, title: 'Even better' });

      expect(prisma.review.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ rating: 5, title: 'Even better' }) }),
      );
      expect(result.rating).toBe(5);
    });

    it('throws 404 when the customer tries to update a review they never wrote', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.findUnique.mockResolvedValue(null);

      await expect(service.update(USER_B, SLUG, { rating: 1 })).rejects.toThrow(NotFoundException);
      expect(prisma.review.update).not.toHaveBeenCalled();
    });
  });

  // ─────────────────────────────────────────────────────────────
  // deleteOwn
  // ─────────────────────────────────────────────────────────────
  describe('deleteOwn', () => {
    it('deletes the user\'s own review', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.deleteMany.mockResolvedValue({ count: 1 });

      const result = await service.deleteOwn(USER_A, SLUG);

      expect(result).toEqual({ deleted: true });
      expect(prisma.review.deleteMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ userId: USER_A, productId: PRODUCT_ID }) }),
      );
    });

    it('throws 404 when the customer has no review to delete', async () => {
      prisma.product.findUnique.mockResolvedValue(publishedProduct());
      prisma.review.deleteMany.mockResolvedValue({ count: 0 });

      await expect(service.deleteOwn(USER_A, SLUG)).rejects.toThrow(NotFoundException);
    });
  });

  // ─────────────────────────────────────────────────────────────
  // adminHide / adminDelete
  // ─────────────────────────────────────────────────────────────
  describe('adminHide', () => {
    it('sets status to hidden', async () => {
      prisma.review.findUnique.mockResolvedValue(makeReview());
      prisma.review.update.mockResolvedValue(makeReview({ status: 'hidden' }));

      await service.adminHide(REVIEW_ID);

      expect(prisma.review.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: REVIEW_ID }, data: { status: 'hidden' } }),
      );
    });

    it('throws 404 when the review does not exist', async () => {
      prisma.review.findUnique.mockResolvedValue(null);

      await expect(service.adminHide(REVIEW_ID)).rejects.toThrow(NotFoundException);
      expect(prisma.review.update).not.toHaveBeenCalled();
    });
  });

  describe('adminDelete', () => {
    it('permanently deletes a review', async () => {
      prisma.review.findUnique.mockResolvedValue(makeReview());
      prisma.review.delete.mockResolvedValue(makeReview());

      const result = await service.adminDelete(REVIEW_ID);

      expect(result).toEqual({ deleted: true });
      expect(prisma.review.delete).toHaveBeenCalledWith({ where: { id: REVIEW_ID } });
    });

    it('throws 404 when the review does not exist', async () => {
      prisma.review.findUnique.mockResolvedValue(null);

      await expect(service.adminDelete(REVIEW_ID)).rejects.toThrow(NotFoundException);
      expect(prisma.review.delete).not.toHaveBeenCalled();
    });
  });
});
