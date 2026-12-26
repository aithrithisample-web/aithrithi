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

export interface StoreShippingConfig {
  freeShippingEnabled: boolean;
  rate: number;
  freeShippingThreshold: number;
}

export const DEFAULT_SHIPPING_CONFIG: StoreShippingConfig = {
  freeShippingEnabled: true,
  rate: 99,
  freeShippingThreshold: 999,
};

export function parseFlatRateShippingConfig(configJson?: string | null): StoreShippingConfig {
  if (!configJson) return DEFAULT_SHIPPING_CONFIG;
  try {
    const parsed = JSON.parse(configJson);
    const rate =
      parsed.rate !== undefined && parsed.rate !== ""
        ? Math.max(0, Number(parsed.rate) || 0)
        : DEFAULT_SHIPPING_CONFIG.rate;
    const freeShippingThreshold =
      parsed.freeShippingThreshold !== undefined && parsed.freeShippingThreshold !== ""
        ? Math.max(0, Number(parsed.freeShippingThreshold) || 0)
        : DEFAULT_SHIPPING_CONFIG.freeShippingThreshold;
    const freeShippingEnabled =
      parsed.freeShippingEnabled !== undefined
        ? Boolean(parsed.freeShippingEnabled)
        : DEFAULT_SHIPPING_CONFIG.freeShippingEnabled;
    return { freeShippingEnabled, rate, freeShippingThreshold };
  } catch {
    return DEFAULT_SHIPPING_CONFIG;
  }
}

export function computeShippingFee(
  subtotal: number,
  config?: Partial<StoreShippingConfig> | null,
  options?: { isMemberFreeShipping?: boolean }
): number {
  if (subtotal <= 0) return 0;
  if (options?.isMemberFreeShipping) return 0;
  const rate =
    config?.rate !== undefined ? Math.max(0, Number(config.rate) || 0) : DEFAULT_SHIPPING_CONFIG.rate;
  const freeEnabled = config?.freeShippingEnabled !== false;
  const threshold =
    config?.freeShippingThreshold !== undefined
      ? Math.max(0, Number(config.freeShippingThreshold) || 0)
      : DEFAULT_SHIPPING_CONFIG.freeShippingThreshold;

  if (freeEnabled && subtotal >= threshold) return 0;
  return rate;
}
