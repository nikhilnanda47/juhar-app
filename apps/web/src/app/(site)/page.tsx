'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { getProducts, getCategories, type Product, type Category } from '@/lib/api';
import ProductImage from '@/components/ProductImage';
import ProductCard from '@/components/ProductCard';
import { homeBannerUrl } from '@/lib/site-media';

// The banner pictures come from the media bucket (home/banner-1.jpg ... banner-3.jpg), like in the app. Set
// NEXT_PUBLIC_MEDIA_URL to the bucket's public address; until then the newest saree photo is shown instead.
const bannerUrl = (i: number) => homeBannerUrl(i, process.env.NEXT_PUBLIC_MEDIA_URL);

// The banner: a few slides, swiped sideways. (Slides 2 and 3 are first drafts of the wording.)
const BANNERS = [
  { eyebrow: 'ROOTED IN TRADITION', title: 'Discover the Beauty of Sambalpuri', cta: 'Explore Collection', alt: 'A woman in a red and black Sambalpuri saree' },
  { eyebrow: 'NEW ARRIVALS', title: 'Fresh from the Loom', cta: 'See What’s New', alt: 'Folded Sambalpuri sarees' },
  { eyebrow: 'HANDWOVEN IN ODISHA', title: 'Every Saree Tells a Story', cta: 'Shop Sarees', alt: 'A weaver at a handloom' },
];
const ARRIVALS_SHOWN = 6;

export default function HomePage() {
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [slide, setSlide] = useState(0);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getProducts({ limit: String(ARRIVALS_SHOWN), sortBy: 'newest' }).then((d) => setNewArrivals(d.items)).catch(() => {});
    getCategories().then((c) => setCategories(c.filter((cat) => cat.active !== false))).catch(() => {});
  }, []);

  // a saree photo stands in for a banner picture that is not in the bucket (yet)
  const fallbackPhoto = newArrivals.find((p) => p.primaryImage)?.primaryImage?.url ?? null;

  const goTo = (i: number) => {
    const el = bannerRef.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="page-container pb-6">
      {/* Search: a pill that opens the Shop with the cursor in its search box */}
      <Link
        href="/shop?focus=search"
        className="flex items-center gap-3 h-12 lg:h-14 px-5 rounded-full bg-surface border border-border text-text-tertiary hover:border-primary/40 transition-colors lg:max-w-2xl lg:mx-auto mt-1"
        aria-label="Search sarees"
      >
        <Search size={20} strokeWidth={1.6} />
        <span className="font-sans text-body-md">Search sarees, colours, weaves...</span>
      </Link>

      {/* Banner */}
      <section className="mt-4 lg:mt-6" aria-label="Featured">
        <div className="relative group/banner">
        <div
          ref={bannerRef}
          onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none rounded-2xl"
        >
          {BANNERS.map((b, i) => (
            <Link key={b.title} href="/shop" className="relative shrink-0 w-full snap-start h-[190px] sm:h-[260px] lg:h-[340px] overflow-hidden bg-primary-dark" aria-label={`${b.eyebrow}: ${b.title}`}>
              {/* the picture fills the right of the banner; the burgundy panel fades into it */}
              <div className="absolute inset-y-0 right-0 w-[70%] lg:w-[62%] bg-primary/40">
                <ProductImage src={bannerUrl(i) ?? fallbackPhoto} alt={b.alt} eager={i === 0} keepOwn />
              </div>
              <div className="absolute inset-0 bg-gradient-to-r from-primary-dark from-35% via-primary-dark/80 to-transparent" />
              <div className="relative h-full flex flex-col justify-center gap-2 lg:gap-4 pl-5 sm:pl-10 lg:pl-16 max-w-[68%] lg:max-w-[52%]">
                <span className="font-sans text-label-sm tracking-[0.14em] text-[#E3C48F]">{b.eyebrow}</span>
                <span className="block w-8 h-0.5 bg-[#E3C48F]" />
                <h2 className="font-serif text-[22px] leading-[28px] sm:text-[30px] sm:leading-[38px] lg:text-[40px] lg:leading-[50px] text-white">{b.title}</h2>
                <span className="mt-1 self-start inline-flex items-center gap-2 h-10 lg:h-12 px-5 lg:px-7 rounded-full border-[1.5px] border-white/90 text-white font-sans text-label-md lg:text-body-md font-semibold">
                  {b.cta} <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Hover-reveal nav arrows — hidden on first/last slide */}
        {slide > 0 && (
          <button
            onClick={() => goTo(slide - 1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-10 h-10 rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/50 opacity-0 group-hover/banner:opacity-100 transition-all duration-200"
          >
            <ChevronLeft size={22} strokeWidth={2} />
          </button>
        )}
        {slide < BANNERS.length - 1 && (
          <button
            onClick={() => goTo(slide + 1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-10 h-10 rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/50 opacity-0 group-hover/banner:opacity-100 transition-all duration-200"
          >
            <ChevronRight size={22} strokeWidth={2} />
          </button>
        )}
        </div>

        <div className="flex justify-center items-center gap-1.5 mt-2.5" role="tablist" aria-label="Banner slides">
          {BANNERS.map((b, i) => (
            <button
              key={b.title}
              role="tab"
              aria-selected={i === slide}
              aria-label={`Slide ${i + 1}`}
              onClick={() => goTo(i)}
              className={`h-1.5 rounded-full transition-all ${i === slide ? 'w-[18px] bg-primary' : 'w-1.5 bg-text-tertiary/40'}`}
            />
          ))}
        </div>
      </section>

      {/* Shop by Collection */}
      {categories.length > 0 && (
        <section className="mt-8">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="page-title">Shop by Collection</h2>
            <Link href="/shop" className="font-sans text-label-md text-brand hover:underline">View all →</Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
            {categories.slice(0, 4).map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="group block bg-surface rounded-xl border border-border overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="relative aspect-[4/3] bg-surface-container-low overflow-hidden">
                  <ProductImage src={cat.coverImage?.url} alt={cat.coverImage?.alt || cat.name} />
                </div>
                <p className="px-3 py-2.5 font-sans text-body-md font-medium text-text-primary truncate">{cat.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="mt-8">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="page-title">New Arrivals</h2>
            <Link href="/shop" className="font-sans text-label-md text-brand hover:underline">View all →</Link>
          </div>
          {/* one row that slides sideways (the next card peeks in at the edge); on a wide screen all six sit in a row */}
          <div className="flex lg:grid lg:grid-cols-3 xl:grid-cols-6 gap-3 lg:gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-4 px-4 md:mx-0 md:px-0">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} className="shrink-0 w-[44%] max-w-[220px] sm:w-[220px] lg:w-auto lg:max-w-none snap-start" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
