import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard, AdminAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';

// ── Public & customer endpoints ──
@ApiTags('Reviews')
@Controller('api/v1/products/:slug/reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Rating breakdown for a product (average + count per star)' })
  summary(@Param('slug') slug: string) {
    return this.reviewsService.summary(slug);
  }

  @Get()
  @ApiOperation({ summary: 'Paginated published reviews for a product' })
  list(@Param('slug') slug: string, @Query('cursor') cursor?: string) {
    return this.reviewsService.list(slug, cursor);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a review (verified purchase required)' })
  create(
    @Param('slug') slug: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(user.id, slug, dto);
  }

  @Patch()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update your review' })
  update(
    @Param('slug') slug: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.update(user.id, slug, dto);
  }

  @Delete()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete your review' })
  deleteOwn(@Param('slug') slug: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reviewsService.deleteOwn(user.id, slug);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Fetch the customer's own review (if any)" })
  myReview(@Param('slug') slug: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reviewsService.myReview(user.id, slug);
  }

  @Get('can-review')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Whether this customer can still submit a review' })
  canReview(@Param('slug') slug: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reviewsService.canReview(user.id, slug);
  }
}

// ── Admin endpoints ──
@ApiTags('Admin: Reviews')
@Controller('api/v1/admin/reviews')
@UseGuards(JwtAuthGuard, AdminAuthGuard, RolesGuard)
@Roles('owner', 'catalog_editor')
@ApiBearerAuth()
export class ReviewsAdminController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Patch(':id/hide')
  @ApiOperation({ summary: 'Hide a review (soft-delete visible to admin only)' })
  hide(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviewsService.adminHide(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Permanently delete a review' })
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviewsService.adminDelete(id);
  }
}
