'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import ProductImage from '@/components/ProductImage';
import { formatPaise, type Product } from '@/lib/api';
import { useWishlist } from '@/lib/wishlist-context';

// A saree in a list (Home, Shop): a bordered card with the photo to the edges (4:3) and the heart on it, then the name,
// the fabric, the price (with the struck-through old price) and, when 3 or fewer are left, a low-stock line. Same as the app's card.
export default function ProductCard({ product, className = '' }: { product: Product; className?: string }) {
  const { isProductSaved, toggleProduct } = useWishlist();
  const price = product.startingPricePaise ?? 0;
  const compare = product.compareAtPaise ?? null;
  const lowStock = product.isAvailable === true && product.totalStock > 0 && product.totalStock <= 3;
  const saved = isProductSaved(product.id);

  return (
    <Link
      href={`/shop/${product.slug}`}
      className={`group block bg-surface rounded-xl border border-border overflow-hidden hover:shadow-md transition-shadow ${className}`}
    >
      <div className="relative aspect-[4/3] bg-surface-container-low overflow-hidden">
        <ProductImage src={product.primaryImage?.url} alt={product.primaryImage?.alt || product.title} />
        {/* the heart is for the whole saree: filled when any colour of it is saved */}
        <button
          className="absolute top-2 right-2 w-9 h-9 rounded-full bg-surface/85 backdrop-blur flex items-center justify-center z-10 hover:bg-surface"
          onClick={(e) => { e.preventDefault(); toggleProduct(product.id, product.firstVariantId); }}
          aria-label={saved ? 'Remove from wishlist' : 'Save this saree'}
          aria-pressed={saved}
        >
          <Heart size={18} className={saved ? 'text-primary fill-primary' : 'text-text-secondary'} strokeWidth={1.8} />
        </button>
      </div>
      <div className="p-3">
        <p className="font-sans text-body-md text-text-primary font-medium truncate">{product.title}</p>
        <p className="font-sans text-body-sm text-text-secondary truncate">{product.fabric || product.weaveMethod || 'Handloom'}</p>
        <div className="flex items-baseline gap-1.5 mt-1">
          <span className="font-sans text-price-md text-text-primary">{formatPaise(price)}</span>
          {compare && compare > price && (
            <span className="font-sans text-body-sm text-text-tertiary line-through">{formatPaise(compare)}</span>
          )}
        </div>
        {lowStock && (
          <p className="font-sans text-body-sm text-warning mt-0.5">
            {product.totalStock === 1 ? 'Only 1 left' : `Only ${product.totalStock} left`}
          </p>
        )}
      </div>
    </Link>
  );
}
