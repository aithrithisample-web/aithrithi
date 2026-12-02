export const dynamic = "force-dynamic";

import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ProductViewClient } from "@/components/product-view-client";
import { getStorePermissions } from "@/lib/permissions";

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const permissions = await getStorePermissions();
  const allowReviews = permissions.check("productReviews").allowed;

  let product = null;
  try {
    product = await prisma.product.findUnique({
      where: { slug: params.slug },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: true,
        category: true,
        reviews: allowReviews
          ? {
              where: { isApproved: true },
              orderBy: { createdAt: "desc" },
            }
          : false,
      },
    });
  } catch (e) {
    // Database unseeded or unreachable
  }

  if (!product) {
    notFound();
  }

  // 1. Fetch Similar / Related Products
  let similarProducts: any[] = [];
  try {
    let explicitIds: string[] = [];
    if (product.relatedProductIds) {
      try {
        const parsed = JSON.parse(product.relatedProductIds);
        if (Array.isArray(parsed)) explicitIds = parsed;
      } catch (e) {}
    }

    if (explicitIds.length > 0) {
      similarProducts = await prisma.product.findMany({
        where: {
          id: { in: explicitIds },
          status: "PUBLISHED",
        },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
          category: true,
        },
        take: 4,
      });
    }

    if (similarProducts.length < 4) {
      const needed = 4 - similarProducts.length;
      const excludeIds = [product.id, ...similarProducts.map((p) => p.id)];
      const categoryMatches = await prisma.product.findMany({
        where: {
          id: { notIn: excludeIds },
          status: "PUBLISHED",
          ...(product.categoryId ? { categoryId: product.categoryId } : {}),
        },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
          category: true,
        },
        take: needed,
      });
      similarProducts = [...similarProducts, ...categoryMatches];

      if (similarProducts.length < 4) {
        const remainingNeeded = 4 - similarProducts.length;
        const allExclude = [product.id, ...similarProducts.map((p) => p.id)];
        const generalFallback = await prisma.product.findMany({
          where: {
            id: { notIn: allExclude },
            status: "PUBLISHED",
          },
          include: {
            images: { orderBy: { sortOrder: "asc" } },
            variants: true,
            category: true,
          },
          take: remainingNeeded,
        });
        similarProducts = [...similarProducts, ...generalFallback];
      }
    }
  } catch (err) {
    console.error("Error fetching similar products:", err);
  }

  // 2. Fetch Combo Deal & Bundle Items
  let comboData: any = null;
  try {
    let bundledProducts: any[] = [];
    let comboTitle = product.comboTitle || "Frequently Bought Together · Luxury Pair";
    let discountPercent = product.comboDiscountPercent || 15;

    let comboIds: string[] = [];
    if (product.comboProductIds) {
      try {
        const parsed = JSON.parse(product.comboProductIds);
        if (Array.isArray(parsed)) comboIds = parsed;
      } catch (e) {}
    }

    if (comboIds.length > 0) {
      bundledProducts = await prisma.product.findMany({
        where: {
          id: { in: comboIds },
          status: "PUBLISHED",
        },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
          category: true,
        },
        take: 3,
      });
    } else {
      // Smart Complementary Pair: Pick 1 or 2 other published products
      const complementaries = await prisma.product.findMany({
        where: {
          id: { not: product.id },
          status: "PUBLISHED",
        },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
          category: true,
        },
        take: 2,
      });
      bundledProducts = complementaries;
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
  } catch (err) {
    console.error("Error fetching combo deals:", err);
  }

  // 3. Fetch Fabric & Care Instructions (per-product override or store default)
  let fabricCareInstructions: string | null = null;
  try {
    const careSettings = await prisma.storeSetting.findMany({
      where: {
        key: { in: ["product_care_instructions_map", "default_fabric_care_instructions"] },
      },
    });
    const mapSetting = careSettings.find((s) => s.key === "product_care_instructions_map");
    const defaultSetting = careSettings.find((s) => s.key === "default_fabric_care_instructions");

    if (mapSetting?.value) {
      try {
        const careMap = JSON.parse(mapSetting.value);
        if (careMap && typeof careMap[product.id] === "string" && careMap[product.id].trim()) {
          fabricCareInstructions = careMap[product.id];
        }
      } catch {}
    }
    if (!fabricCareInstructions && defaultSetting?.value?.trim()) {
      fabricCareInstructions = defaultSetting.value;
    }
  } catch (err) {
    console.error("Error fetching fabric care instructions:", err);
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
