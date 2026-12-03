export interface PriceableProduct {
  regularPrice: number;
  salePrice?: number | null;
}

export interface PriceableVariant {
  id?: string;
  price?: number | null;
}

/**
 * Resolves the active display and checkout price for a product or selected variant.
 * Uniform-priced variants inherit updates to product regularPrice/salePrice automatically,
 * while variants with distinct per-variant pricing preserve their custom price.
 */
export function computeEffectiveProductPrice(
  product: PriceableProduct,
  variant?: PriceableVariant | null,
  variants?: PriceableVariant[]
): number {
  const regular = Number(product.regularPrice || 0);
  const sale =
    product.salePrice !== null && product.salePrice !== undefined
      ? Number(product.salePrice)
      : 0;
  const hasActiveSale = sale > 0 && (regular <= 0 || sale < regular);
  const effectiveProductPrice = hasActiveSale ? sale : regular;

  if (variant && Number(variant.price) > 0) {
    const varPrice = Number(variant.price);
    const distinctPrices = new Set(
      (variants || []).map((v) => Number(v.price || 0)).filter((p) => p > 0)
    );
    const hasCustomPerVariantPricing = distinctPrices.size > 1 && varPrice !== regular;
    if (hasCustomPerVariantPricing) {
      return varPrice;
    }
  }

  return effectiveProductPrice;
}
