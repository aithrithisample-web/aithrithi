"use client";

import { memo } from "react";
import Link from "next/link";

export const ProductCard = memo(function ProductCard({
  product,
  showReviews = true,
}: {
  product: any;
  showReviews?: boolean;
}) {
  const isOutOfStock = (product.stockQuantity ?? 0) <= 0;

  const primaryImg =
    product.images?.[0]?.url ||
    "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80";
  const secondaryImg = product.images?.[1]?.url;

  const effectivePrice = product.salePrice || product.regularPrice || product.price || 0;
  const regularPrice = product.regularPrice || product.compareAtPrice || product.price || 0;
  const salePrice = product.salePrice || (product.compareAtPrice && product.price < product.compareAtPrice ? product.price : null);
  const hasDiscount = Boolean(salePrice && regularPrice && salePrice < regularPrice);

  return (
    <div
      className="group rounded-none transition-all duration-300 flex flex-col justify-start relative"
      style={{ backgroundColor: "var(--store-card-bg, #FFFFFF)" }}
    >
      {/* Product Image — Vedhika Tall 2:3 Portrait Aspect Ratio */}
      <Link href={`/product/${product.slug}`} className="block relative aspect-[2/3] bg-[#F7F7F7] overflow-hidden">
        <img
          src={primaryImg}
          alt={product.title}
          loading="lazy"
          decoding="async"
          className={`w-full h-full object-cover transform-gpu transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOutOfStock
              ? "opacity-75 grayscale-[20%]"
              : secondaryImg
              ? "group-hover:opacity-0"
              : "group-hover:scale-105"
          }`}
        />

        {/* Secondary Angle Image (Shopify Kalles / Vedhika Crossfade on Hover) */}
        {secondaryImg && !isOutOfStock && (
          <img
            src={secondaryImg}
            alt={`${product.title} alternate angle`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover absolute inset-0 opacity-0 group-hover:opacity-100 group-hover:scale-105 transform-gpu transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
        )}

        {/* Minimal Subtle Badges */}
        {isOutOfStock && (
          <div className="absolute top-2.5 left-2.5 z-10">
            <span
              className="px-2 py-0.5 rounded-none text-[9px] font-sans font-medium tracking-[0.12em] uppercase text-white"
              style={{ backgroundColor: "var(--store-primary, #222222)" }}
            >
              Sold Out
            </span>
          </div>
        )}
        {!isOutOfStock && hasDiscount && (
          <div className="absolute top-2.5 left-2.5 z-10">
            <span
              className="px-2 py-0.5 rounded-none text-[9px] font-sans font-medium tracking-[0.12em] uppercase"
              style={{
                backgroundColor: "var(--store-primary, #222222)",
                color: "var(--store-accent, #DEB660)",
              }}
            >
              Sale
            </span>
          </div>
        )}
      </Link>

      {/* Product Info (Theme-Synced Typography & Colors) */}
      <div className="pt-2 sm:pt-3 space-y-1 flex-grow flex flex-col justify-start text-left">
        <Link href={`/product/${product.slug}`}>
          <h3
            className="font-sans font-medium text-[12px] sm:text-[14px] uppercase tracking-[0.08em] transition-colors leading-[1.5] line-clamp-3 sm:line-clamp-4 hover:opacity-80"
            style={{ color: "var(--store-text, #191919)" }}
          >
            {product.title}
          </h3>
        </Link>

        <div className="pt-0.5 flex items-baseline gap-2">
          <span
            className="text-xs sm:text-[14px] font-medium font-sans"
            style={{ color: "var(--store-text, #191919)" }}
          >
            Rs. {effectivePrice.toLocaleString("en-IN")}.00
          </span>
          {hasDiscount && (
            <span
              className="text-[11px] sm:text-[12px] line-through font-sans"
              style={{ color: "var(--store-text-muted, #878787)" }}
            >
              Rs. {regularPrice.toLocaleString("en-IN")}.00
            </span>
          )}
        </div>
      </div>
    </div>
  );
});
