import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsInt, Min, IsEnum, IsUUID, IsArray, IsBoolean, ArrayMaxSize, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { ProductSortBy } from '@juhar/shared';

// One value or several: ?fabric=Cotton, or ?fabric=Cotton&fabric=Pure%20Silk (a saree matches any of them). An empty value means no filter.
const toList = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') return undefined;
  const list = (Array.isArray(value) ? value : [value]).filter((v) => v !== '');
  return list.length > 0 ? list : undefined;
};

export class ProductQueryDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'Search in title, description, tags' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'Pure Silk', type: [String], description: 'One or more values; a saree matching any of them is shown' })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(25)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  fabric?: string[];

  @ApiPropertyOptional({ example: 'Handloom Ikat', type: [String], description: 'One or more values; a saree matching any of them is shown' })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(25)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  weaveMethod?: string[];

  @ApiPropertyOptional({ example: 'Maroon', type: [String], description: 'One or more values; a saree matching any of them is shown' })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(25)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  color?: string[];

  @ApiPropertyOptional({ description: 'Min price in paise' })
  @IsOptional()
  @IsInt()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ description: 'Max price in paise' })
  @IsOptional()
  @IsInt()
  maxPrice?: number;

  @ApiPropertyOptional({ description: 'Only sarees with a colour (matching the colour filter, if any) that is in stock. Send true to filter.' })
  @IsOptional()
  // The global pipe converts "false" to true on its own, so read the raw value
  @Transform(({ obj }) => obj.inStock === true || obj.inStock === 'true' || obj.inStock === '1')
  @IsBoolean()
  inStock?: boolean;

  @ApiPropertyOptional({ enum: ProductSortBy, default: ProductSortBy.NEWEST })
  @IsOptional()
  @IsEnum(ProductSortBy)
  sortBy?: ProductSortBy = ProductSortBy.NEWEST;
}
