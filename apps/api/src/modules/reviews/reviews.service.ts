import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

const PAGE_SIZE = 10;

function isDuplicateReview(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveProductId(slug: string): Promise<string> {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      select: { id: true, publishStatus: true },
    });
    if (!product || product.publishStatus !== 'published') throw new NotFoundException('PRODUCT_NOT_FOUND');
    return product.id;
  }

  /** The orderId of a delivered order that contains this product, or null. */
  private async findDeliveredOrderId(userId: string, productId: string): Promise<string | null> {
    const item = await this.prisma.orderItem.findFirst({
      where: {
        order: { userId, status: 'delivered' },
        variant: { productId },
      },
      select: { orderId: true },
      orderBy: { createdAt: 'desc' },
    });
    return item?.orderId ?? null;
  }

  async create(userId: string, slug: string, dto: CreateReviewDto) {
    const productId = await this.resolveProductId(slug);

    // only customers who received the item can review it
    const orderId = await this.findDeliveredOrderId(userId, productId);
    if (!orderId) throw new ForbiddenException('MUST_PURCHASE_BEFORE_REVIEWING');

    try {
      return await this.prisma.review.create({
        data: { productId, userId, orderId, rating: dto.rating, title: dto.title, body: dto.body },
        select: { id: true, rating: true, title: true, body: true, createdAt: true },
      });
    } catch (err) {
      if (isDuplicateReview(err)) throw new ConflictException('ALREADY_REVIEWED');
      throw err;
    }
  }

  async list(slug: string, cursor?: string) {
    const productId = await this.resolveProductId(slug);

    // The cursor is the createdAt of the last review on the previous page (an ISO date).
    // Anything else is a bad request, not a server error.
    let before: Date | undefined;
    if (cursor) {
      before = new Date(cursor);
      if (Number.isNaN(before.getTime())) throw new BadRequestException('INVALID_CURSOR');
    }

    const where: Prisma.ReviewWhereInput = {
      productId,
      status: 'published',
      ...(before ? { createdAt: { lt: before } } : {}),
    };

    const reviews = await this.prisma.review.findMany({
      where,
      select: {
        id: true, rating: true, title: true, body: true, createdAt: true,
        orderId: true,
        user: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: PAGE_SIZE + 1,
    });

    const hasMore = reviews.length > PAGE_SIZE;
    const items = hasMore ? reviews.slice(0, PAGE_SIZE) : reviews;
    const nextCursor = hasMore ? items[items.length - 1].createdAt.toISOString() : null;

    return {
      items: items.map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        body: r.body,
        createdAt: r.createdAt,
        verified: !!r.orderId,
        reviewer: r.user.name ?? 'Customer',
      })),
      hasMore,
      nextCursor,
    };
  }

  async summary(slug: string) {
    const productId = await this.resolveProductId(slug);

    const rows = await this.prisma.review.groupBy({
      by: ['rating'],
      where: { productId, status: 'published' },
      _count: { rating: true },
    });

    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let total = 0;
    let sum = 0;
    for (const row of rows) {
      counts[row.rating] = row._count.rating;
      total += row._count.rating;
      sum += row.rating * row._count.rating;
    }

    return {
      average: total > 0 ? Math.round((sum / total) * 10) / 10 : null,
      total,
      breakdown: counts,
    };
  }

  async myReview(userId: string, slug: string) {
    const productId = await this.resolveProductId(slug);
    const review = await this.prisma.review.findUnique({
      where: { productId_userId: { productId, userId } },
      select: { id: true, rating: true, title: true, body: true, createdAt: true },
    });
    return { review };
  }

  async canReview(userId: string, slug: string) {
    const product = await this.prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!product) return { canReview: false };

    const [existing, orderId] = await Promise.all([
      this.prisma.review.findUnique({
        where: { productId_userId: { productId: product.id, userId } },
        select: { id: true },
      }),
      this.findDeliveredOrderId(userId, product.id),
    ]);

    return { canReview: !existing && !!orderId };
  }

  async adminHide(reviewId: string) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId }, select: { id: true } });
    if (!review) throw new NotFoundException('REVIEW_NOT_FOUND');
    return this.prisma.review.update({ where: { id: reviewId }, data: { status: 'hidden' }, select: { id: true, status: true } });
  }

  async adminDelete(reviewId: string) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId }, select: { id: true } });
    if (!review) throw new NotFoundException('REVIEW_NOT_FOUND');
    await this.prisma.review.delete({ where: { id: reviewId } });
    return { deleted: true };
  }

  async update(userId: string, slug: string, dto: CreateReviewDto) {
    const productId = await this.resolveProductId(slug);
    const existing = await this.prisma.review.findUnique({
      where: { productId_userId: { productId, userId } },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('REVIEW_NOT_FOUND');
    return this.prisma.review.update({
      where: { id: existing.id },
      data: { rating: dto.rating, title: dto.title, body: dto.body },
      select: { id: true, rating: true, title: true, body: true, createdAt: true, updatedAt: true },
    });
  }

  async deleteOwn(userId: string, slug: string) {
    const productId = await this.resolveProductId(slug);
    const { count } = await this.prisma.review.deleteMany({
      where: { productId, userId },
    });
    if (count === 0) throw new NotFoundException('REVIEW_NOT_FOUND');
    return { deleted: true };
  }
}
