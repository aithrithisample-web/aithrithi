export const dynamic = "force-dynamic";

import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ProductViewClient } from "@/components/product-view-client";
import { getStorePermissions } from "@/lib/permissions";
import { getCachedStoreSettingsMap } from "@/lib/theme-cache";

const CARD_PRODUCT_SELECT = {
  id: true,
  title: true,
  slug: true,
  regularPrice: true,
  salePrice: true,
  stockQuantity: true,
  featured: true,
  images: {
    take: 2,
    orderBy: { sortOrder: "asc" as const },
    select: { url: true, altText: true },
  },
  category: { select: { name: true, slug: true } },
};

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const [permissions, rawProduct, careSettingsMap] = await Promise.all([
    getStorePermissions().catch(() => null),
    prisma.product
      .findUnique({
        where: { slug: params.slug },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
          category: true,
          reviews: {
            where: { isApproved: true },
            orderBy: { createdAt: "desc" },
          },
        },
      })
      .catch(() => null),
    getCachedStoreSettingsMap(["product_care_instructions_map", "default_fabric_care_instructions"]).catch(
      () => ({} as Record<string, string | null>)
    ),
  ]);

  if (!rawProduct) {
    notFound();
  }

  const allowReviews = permissions ? permissions.check("productReviews").allowed : true;
  const product = allowReviews ? rawProduct : { ...rawProduct, reviews: [] };

  let explicitRelatedIds: string[] = [];
  if (product.relatedProductIds) {
    try {
      const parsed = JSON.parse(product.relatedProductIds);
      if (Array.isArray(parsed)) explicitRelatedIds = parsed;
    } catch {}
  }

  let comboIds: string[] = [];
  if (product.comboProductIds) {
    try {
      const parsed = JSON.parse(product.comboProductIds);
      if (Array.isArray(parsed)) comboIds = parsed;
    } catch {}
  }

  // Parallel fetch for similar products & combo deal candidates
  const [explicitRelated, fallbackCandidates, explicitCombo] = await Promise.all([
    explicitRelatedIds.length > 0
      ? prisma.product
          .findMany({
            where: { id: { in: explicitRelatedIds }, status: "PUBLISHED" },
            select: CARD_PRODUCT_SELECT,
            take: 4,
          })
          .catch(() => [])
      : Promise.resolve([]),
    prisma.product
      .findMany({
        where: { id: { not: product.id }, status: "PUBLISHED" },
        select: { ...CARD_PRODUCT_SELECT, categoryId: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      })
      .catch(() => []),
    comboIds.length > 0
      ? prisma.product
          .findMany({
            where: { id: { in: comboIds }, status: "PUBLISHED" },
            select: CARD_PRODUCT_SELECT,
            take: 3,
          })
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  // 1. Assemble Similar / Related Products (explicit -> same category -> general fallback)
  let similarProducts: any[] = [...explicitRelated];
  if (similarProducts.length < 4) {
    const usedIds = new Set([product.id, ...similarProducts.map((p) => p.id)]);
    const sameCategory = fallbackCandidates.filter(
      (p) => !usedIds.has(p.id) && product.categoryId && p.categoryId === product.categoryId
    );
    for (const item of sameCategory) {
      if (similarProducts.length >= 4) break;
      similarProducts.push(item);
      usedIds.add(item.id);
    }
    if (similarProducts.length < 4) {
      for (const item of fallbackCandidates) {
        if (similarProducts.length >= 4) break;
        if (!usedIds.has(item.id)) {
          similarProducts.push(item);
          usedIds.add(item.id);
        }
      }
    }
  }

  // 2. Assemble Combo Deal & Bundle Items
  let comboData: any = null;
  let bundledProducts = explicitCombo;
  let comboTitle = product.comboTitle || "Frequently Bought Together · Luxury Pair";
  let discountPercent = product.comboDiscountPercent || 15;

  if (bundledProducts.length === 0 && comboIds.length === 0) {
    bundledProducts = fallbackCandidates.slice(0, 2);
    comboTitle = "Frequently Bought Together · Handcrafted Ensemble";
    discountPercent = 10;
  }

  if (bundledProducts.length > 0) {
    comboData = {
      comboTitle,
      discountPercent,
      bundledProducts,
    };
  }

  // 3. Resolve Fabric & Care Instructions
  let fabricCareInstructions: string | null = null;
  const mapVal = careSettingsMap["product_care_instructions_map"];
  const defaultVal = careSettingsMap["default_fabric_care_instructions"];
  if (mapVal) {
    try {
      const careMap = JSON.parse(mapVal);
      if (careMap && typeof careMap[product.id] === "string" && careMap[product.id].trim()) {
        fabricCareInstructions = careMap[product.id];
      }
    } catch {}
  }
  if (!fabricCareInstructions && defaultVal?.trim()) {
    fabricCareInstructions = defaultVal;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <ProductViewClient
        product={product}
        allowReviews={allowReviews}
        similarProducts={similarProducts}
        comboData={comboData}
        fabricCareInstructions={fabricCareInstructions}
      />
    </div>
  );
}
