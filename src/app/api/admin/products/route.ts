export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { invalidateStorefrontCaches } from "@/lib/theme-cache";

const DEFAULT_FABRIC_CARE = [
  "Dry clean only recommended for pure handlooms & silks.",
  "Store wrapped in clean white muslin cloth.",
  "Avoid direct perfume sprays on gold zari borders.",
  "Iron on low heat with protective cloth on the reverse side.",
].join("\n");

async function getCareInstructionsSettings() {
  let careMap: Record<string, string> = {};
  let defaultCare = DEFAULT_FABRIC_CARE;
  try {
    const settings = await prisma.storeSetting.findMany({
      where: {
        key: { in: ["product_care_instructions_map", "default_fabric_care_instructions"] },
      },
    });
    const mapRec = settings.find((s) => s.key === "product_care_instructions_map");
    const defRec = settings.find((s) => s.key === "default_fabric_care_instructions");
    if (mapRec?.value) {
      const parsed = JSON.parse(mapRec.value);
      if (parsed && typeof parsed === "object") careMap = parsed;
    }
    if (defRec?.value?.trim()) {
      defaultCare = defRec.value;
    }
  } catch {}
  return { careMap, defaultCare };
}

async function saveCareInstructionsSetting(
  productId: string,
  fabricCareInstructions?: string,
  saveCareAsDefault?: boolean
) {
  if (fabricCareInstructions === undefined) return;
  try {
    const trimmed = String(fabricCareInstructions || "").trim();
    const mapSetting = await prisma.storeSetting.findUnique({
      where: { key: "product_care_instructions_map" },
    });
    let careMap: Record<string, string> = {};
    if (mapSetting?.value) {
      try {
        const parsed = JSON.parse(mapSetting.value);
        if (parsed && typeof parsed === "object") careMap = parsed;
      } catch {}
    }

    if (trimmed) {
      careMap[productId] = trimmed;
    } else {
      delete careMap[productId];
    }

    await prisma.storeSetting.upsert({
      where: { key: "product_care_instructions_map" },
      update: { value: JSON.stringify(careMap) },
      create: { key: "product_care_instructions_map", value: JSON.stringify(careMap) },
    });

    if (saveCareAsDefault && trimmed) {
      await prisma.storeSetting.upsert({
        where: { key: "default_fabric_care_instructions" },
        update: { value: trimmed },
        create: { key: "default_fabric_care_instructions", value: trimmed },
      });
    }
  } catch (e) {
    console.error("Error saving fabric care instructions:", e);
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.toLowerCase();
    const id = searchParams.get("id");

    // Single product fetch
    if (id) {
      const product = await prisma.product.findUnique({
        where: { id },
        include: {
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
          reviews: { orderBy: { createdAt: "desc" } },
        },
      });

      if (!product) {
        return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
      }

      // Populate Related Products
      let relatedProducts: any[] = [];
      if (product.relatedProductIds) {
        try {
          const ids: string[] = JSON.parse(product.relatedProductIds);
          if (Array.isArray(ids) && ids.length > 0) {
            relatedProducts = await prisma.product.findMany({
              where: { id: { in: ids } },
              include: { images: { where: { isPrimary: true }, take: 1 } },
            });
          }
        } catch {
          // Fallback if comma-separated
          const ids = product.relatedProductIds.split(",").map((s) => s.trim()).filter(Boolean);
          if (ids.length > 0) {
            relatedProducts = await prisma.product.findMany({
              where: { id: { in: ids } },
              include: { images: { where: { isPrimary: true }, take: 1 } },
            });
          }
        }
      }

      // Populate Combo Bundled Products
      let comboProducts: any[] = [];
      if (product.comboProductIds) {
        try {
          const ids: string[] = JSON.parse(product.comboProductIds);
          if (Array.isArray(ids) && ids.length > 0) {
            comboProducts = await prisma.product.findMany({
              where: { id: { in: ids } },
              include: { images: { where: { isPrimary: true }, take: 1 } },
            });
          }
        } catch {
          const ids = product.comboProductIds.split(",").map((s) => s.trim()).filter(Boolean);
          if (ids.length > 0) {
            comboProducts = await prisma.product.findMany({
              where: { id: { in: ids } },
              include: { images: { where: { isPrimary: true }, take: 1 } },
            });
          }
        }
      }

      // Check if product is marked as Best Seller
      let isBestSeller = false;
      try {
        const bsSetting = await prisma.storeSetting.findUnique({
          where: { key: "bestseller_product_ids" },
        });
        if (bsSetting?.value) {
          const parsed = JSON.parse(bsSetting.value);
          if (Array.isArray(parsed) && parsed.includes(product.id)) isBestSeller = true;
        }
      } catch {}

      const { careMap, defaultCare } = await getCareInstructionsSettings();

      return NextResponse.json({
        success: true,
        product: {
          ...product,
          isBestSeller,
          fabricCareInstructions: careMap[product.id] ?? defaultCare,
          relatedProducts,
          comboProducts,
        },
        defaultFabricCareInstructions: defaultCare,
      });
    }

    // Parallel fetch Best Sellers, Products, Care Settings, and Categories
    const [bsSetting, products, careSettings, categories] = await Promise.all([
      prisma.storeSetting.findUnique({ where: { key: "bestseller_product_ids" } }).catch(() => null),
      prisma.product.findMany({
        where: search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { sku: { contains: search, mode: "insensitive" } },
              ],
            }
          : undefined,
        include: {
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      getCareInstructionsSettings(),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    let bestSellerIds: string[] = [];
    if (bsSetting?.value) {
      try {
        const parsed = JSON.parse(bsSetting.value);
        if (Array.isArray(parsed)) bestSellerIds = parsed;
      } catch {}
    }

    const { careMap, defaultCare } = careSettings;

    const enrichedProducts = products.map((p) => ({
      ...p,
      isBestSeller: bestSellerIds.includes(p.id),
      fabricCareInstructions: careMap[p.id] ?? "",
    }));

    return NextResponse.json({
      success: true,
      products: enrichedProducts,
      categories,
      bestSellerIds,
      defaultFabricCareInstructions: defaultCare,
    });
  } catch (err: any) {
    console.error("GET /api/admin/products error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      title,
      slug,
      shortDescription,
      description,
      regularPrice,
      salePrice,
      sku,
      stockQuantity = 0,
      categoryId,
      imageUrl,
      images = [],
      videoUrl,
      videoTitle,
      relatedProductIds,
      isComboDeal = false,
      comboProductIds,
      comboDiscountPercent = 0,
      comboTitle,
      featured = false,
      isBestSeller = false,
      fabricCareInstructions,
      saveCareAsDefault = false,
      variants = [],
    } = body;

    if (!title || !regularPrice) {
      return NextResponse.json({ success: false, error: "Product Title and Regular Price are required." }, { status: 400 });
    }

    const cleanSlug =
      slug ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "") +
        `-${Date.now().toString().slice(-4)}`;

    const generatedSku = sku ? sku.trim().toUpperCase() : `SKU-${Math.floor(100000 + Math.random() * 900000)}`;

    // Prepare image records (support both single imageUrl and images array)
    const imageCreateList: any[] = [];
    if (Array.isArray(images) && images.length > 0) {
      images.forEach((img: any, idx: number) => {
        const url = typeof img === "string" ? img : img.url;
        if (url) {
          imageCreateList.push({
            url,
            altText: img.altText || `${title} photo ${idx + 1}`,
            isPrimary: img.isPrimary !== undefined ? img.isPrimary : idx === 0,
            sortOrder: img.sortOrder || idx + 1,
          });
        }
      });
    } else if (imageUrl) {
      imageCreateList.push({
        url: imageUrl,
        altText: title,
        isPrimary: true,
        sortOrder: 1,
      });
    }

    // Format relatedProductIds and comboProductIds as JSON string
    const formattedRelated = Array.isArray(relatedProductIds)
      ? JSON.stringify(relatedProductIds)
      : relatedProductIds || null;

    const formattedCombo = Array.isArray(comboProductIds)
      ? JSON.stringify(comboProductIds)
      : comboProductIds || null;

    // Calculate aggregated stock quantity if variants are supplied
    const parsedVariants = Array.isArray(variants) ? variants : [];
    const totalVariantStock = parsedVariants.reduce((sum: number, v: any) => sum + (parseInt(v.stockQuantity) || 0), 0);
    const finalStockQuantity = parsedVariants.length > 0 ? totalVariantStock : (parseInt(stockQuantity) || 0);

    const product = await prisma.product.create({
      data: {
        title: title.trim(),
        slug: cleanSlug,
        shortDescription: shortDescription || null,
        description: description || title,
        regularPrice: parseFloat(regularPrice),
        salePrice: salePrice ? parseFloat(salePrice) : null,
        sku: generatedSku,
        stockQuantity: finalStockQuantity,
        categoryId: categoryId || null,
        status: "PUBLISHED",
        featured: Boolean(featured),
        videoUrl: videoUrl ? videoUrl.trim() : null,
        videoTitle: videoTitle ? videoTitle.trim() : null,
        relatedProductIds: formattedRelated,
        isComboDeal: Boolean(isComboDeal),
        comboProductIds: formattedCombo,
        comboDiscountPercent: comboDiscountPercent ? parseFloat(comboDiscountPercent) : 0,
        comboTitle: comboTitle ? comboTitle.trim() : null,
        images: imageCreateList.length > 0 ? { create: imageCreateList } : undefined,
        variants:
          parsedVariants.length > 0
            ? {
                create: parsedVariants.map((v: any, idx: number) => {
                  const size = (v.size || v.attributes?.size || "").trim();
                  const color = (v.color || v.attributes?.color || "").trim();
                  const colorHex = (v.colorHex || v.attributes?.colorHex || "").trim();
                  const autoTitle =
                    v.title ||
                    (size && color ? `${size} / ${color}` : size ? `Size: ${size}` : color ? `Color: ${color}` : `Variant ${idx + 1}`);
                  const autoSku =
                    v.sku && v.sku.trim()
                      ? v.sku.trim().toUpperCase()
                      : `${generatedSku}-${size || "VAR"}-${color || idx + 1}`.replace(/[^A-Za-z0-9-]/g, "").toUpperCase();
                  return {
                    title: autoTitle,
                    sku: autoSku,
                    price: parseFloat(v.price || (salePrice ? salePrice : regularPrice)),
                    stockQuantity: parseInt(v.stockQuantity || 0),
                    attributesJson: JSON.stringify({
                      size,
                      color,
                      colorHex,
                      ...(v.attributes || {}),
                    }),
                  };
                }),
              }
            : undefined,
      },
      include: { images: true, variants: true, category: true },
    });

    // Record initial inventory log
    await prisma.inventoryLog.create({
      data: {
        productId: product.id,
        changeAmount: product.stockQuantity,
        resultingStock: product.stockQuantity,
        reason: "RESTOCK",
        notes: "Initial inventory provisioning during product creation.",
      },
    });

    if (isBestSeller) {
      try {
        const bsSetting = await prisma.storeSetting.findUnique({
          where: { key: "bestseller_product_ids" },
        });
        let ids: string[] = [];
        if (bsSetting?.value) {
          const parsed = JSON.parse(bsSetting.value);
          if (Array.isArray(parsed)) ids = parsed;
        }
        if (!ids.includes(product.id)) {
          ids.push(product.id);
          await prisma.storeSetting.upsert({
            where: { key: "bestseller_product_ids" },
            update: { value: JSON.stringify(ids) },
            create: { key: "bestseller_product_ids", value: JSON.stringify(ids) },
          });
        }
      } catch (e) {
        console.error("Error setting bestseller in POST:", e);
      }
    }

    await saveCareInstructionsSetting(product.id, fabricCareInstructions, Boolean(saveCareAsDefault));
    invalidateStorefrontCaches();

    return NextResponse.json({ success: true, product, message: `Product "${product.title}" created successfully.` });
  } catch (err: any) {
    console.error("POST /api/admin/products error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      id,
      title,
      slug,
      shortDescription,
      description,
      regularPrice,
      salePrice,
      stockQuantity,
      status,
      categoryId,
      featured,
      isBestSeller,
      fabricCareInstructions,
      saveCareAsDefault,
      images,
      videoUrl,
      videoTitle,
      relatedProductIds,
      isComboDeal,
      comboProductIds,
      comboDiscountPercent,
      comboTitle,
      variants,
    } = body;

    if (!id) return NextResponse.json({ success: false, error: "Product ID required." }, { status: 400 });

    const existingProduct = await prisma.product.findUnique({
      where: { id },
      select: { sku: true, slug: true, regularPrice: true, salePrice: true },
    });

    const oldRegular = Number(existingProduct?.regularPrice || 0);
    const oldSale = existingProduct?.salePrice ? Number(existingProduct.salePrice) : null;
    const oldEffective = oldSale && oldSale > 0 && oldSale < oldRegular ? oldSale : oldRegular;

    const newRegular = regularPrice !== undefined ? parseFloat(regularPrice) : oldRegular;
    const newSale = salePrice !== undefined ? (salePrice ? parseFloat(salePrice) : null) : oldSale;
    const newEffective = newSale && newSale > 0 && (newRegular <= 0 || newSale < newRegular) ? newSale : newRegular;

    const updateData: any = {};
    if (title !== undefined) updateData.title = title.trim();
    if (slug !== undefined) updateData.slug = slug.trim();
    if (shortDescription !== undefined) updateData.shortDescription = shortDescription;
    if (description !== undefined) updateData.description = description;
    if (regularPrice !== undefined) updateData.regularPrice = parseFloat(regularPrice);
    if (salePrice !== undefined) updateData.salePrice = salePrice ? parseFloat(salePrice) : null;
    if (stockQuantity !== undefined) updateData.stockQuantity = parseInt(stockQuantity);
    if (status !== undefined) updateData.status = status;
    if (categoryId !== undefined) updateData.categoryId = categoryId || null;
    if (featured !== undefined) updateData.featured = Boolean(featured);
    if (videoUrl !== undefined) updateData.videoUrl = videoUrl ? videoUrl.trim() : null;
    if (videoTitle !== undefined) updateData.videoTitle = videoTitle ? videoTitle.trim() : null;

    if (relatedProductIds !== undefined) {
      updateData.relatedProductIds = Array.isArray(relatedProductIds)
        ? JSON.stringify(relatedProductIds)
        : relatedProductIds;
    }

    if (isComboDeal !== undefined) updateData.isComboDeal = Boolean(isComboDeal);
    if (comboProductIds !== undefined) {
      updateData.comboProductIds = Array.isArray(comboProductIds)
        ? JSON.stringify(comboProductIds)
        : comboProductIds;
    }
    if (comboDiscountPercent !== undefined) {
      updateData.comboDiscountPercent = comboDiscountPercent ? parseFloat(comboDiscountPercent) : 0;
    }
    if (comboTitle !== undefined) updateData.comboTitle = comboTitle ? comboTitle.trim() : null;

    // Handle full image replacement if provided
    if (Array.isArray(images)) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      const imageCreateList = images.map((img: any, idx: number) => ({
        productId: id,
        url: typeof img === "string" ? img : img.url,
        altText: img.altText || `${title || "Product"} photo ${idx + 1}`,
        isPrimary: img.isPrimary !== undefined ? img.isPrimary : idx === 0,
        sortOrder: img.sortOrder || idx + 1,
      }));
      if (imageCreateList.length > 0) {
        await prisma.productImage.createMany({ data: imageCreateList });
      }
    }

    // Handle full variants replacement if provided
    if (variants !== undefined && Array.isArray(variants)) {
      await prisma.productVariant.deleteMany({ where: { productId: id } });
      if (variants.length > 0) {
        const baseSku = existingProduct?.sku || "SKU";
        const variantCreateList = variants.map((v: any, idx: number) => {
          const size = (v.size || v.attributes?.size || "").trim();
          const color = (v.color || v.attributes?.color || "").trim();
          const colorHex = (v.colorHex || v.attributes?.colorHex || "").trim();
          const autoTitle =
            v.title ||
            (size && color ? `${size} / ${color}` : size ? `Size: ${size}` : color ? `Color: ${color}` : `Variant ${idx + 1}`);
          const autoSku =
            v.sku && v.sku.trim()
              ? v.sku.trim().toUpperCase()
              : `${baseSku}-${size || "VAR"}-${color || (idx + 1)}-${Date.now().toString().slice(-4)}`.replace(/[^A-Za-z0-9-]/g, "").toUpperCase();

          // If variant had no custom override (matched old regular/effective price), inherit updated effective price
          const parsedVarPrice = v.price !== undefined && v.price !== "" ? parseFloat(v.price) : NaN;
          const isStaleInheritedPrice =
            Number.isNaN(parsedVarPrice) ||
            parsedVarPrice === oldRegular ||
            parsedVarPrice === oldEffective;
          const resolvedVarPrice = isStaleInheritedPrice ? newEffective : parsedVarPrice;

          return {
            productId: id,
            title: autoTitle,
            sku: autoSku,
            price: resolvedVarPrice,
            stockQuantity: parseInt(v.stockQuantity || 0),
            attributesJson: JSON.stringify({
              size,
              color,
              colorHex,
              ...(v.attributes || {}),
            }),
          };
        });
        await prisma.productVariant.createMany({ data: variantCreateList });
        // Automatically synchronize total product stock with variants
        updateData.stockQuantity = variants.reduce((acc: number, v: any) => acc + (parseInt(v.stockQuantity) || 0), 0);
      }
    } else if (regularPrice !== undefined || salePrice !== undefined) {
      // Partial price update without variants array: sync uniform/inherited variants automatically
      await prisma.productVariant.updateMany({
        where: {
          productId: id,
          price: { in: Array.from(new Set([oldRegular, oldEffective])) },
        },
        data: { price: newEffective },
      });
    }

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: { images: true, category: true, variants: true },
    });

    if (isBestSeller !== undefined) {
      try {
        const bsSetting = await prisma.storeSetting.findUnique({
          where: { key: "bestseller_product_ids" },
        });
        let ids: string[] = [];
        if (bsSetting?.value) {
          const parsed = JSON.parse(bsSetting.value);
          if (Array.isArray(parsed)) ids = parsed;
        }
        if (isBestSeller) {
          if (!ids.includes(id)) ids.push(id);
        } else {
          ids = ids.filter((item) => item !== id);
        }
        await prisma.storeSetting.upsert({
          where: { key: "bestseller_product_ids" },
          update: { value: JSON.stringify(ids) },
          create: { key: "bestseller_product_ids", value: JSON.stringify(ids) },
        });
      } catch (e) {
        console.error("Error updating bestseller setting in PUT:", e);
      }
    }

    await saveCareInstructionsSetting(id, fabricCareInstructions, Boolean(saveCareAsDefault));
    invalidateStorefrontCaches();
    try {
      revalidatePath("/", "layout");
      revalidatePath("/shop");
      if (product.slug) revalidatePath(`/product/${product.slug}`);
      if (existingProduct?.slug && existingProduct.slug !== product.slug) {
        revalidatePath(`/product/${existingProduct.slug}`);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      product: {
        ...product,
        isBestSeller: Boolean(isBestSeller),
        fabricCareInstructions: fabricCareInstructions ?? undefined,
      },
      message: `Product "${product.title}" updated successfully.`,
    });
  } catch (err: any) {
    console.error("PUT /api/admin/products error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ success: false, error: "ID required" }, { status: 400 });

    await prisma.product.delete({ where: { id } });
    invalidateStorefrontCaches();
    return NextResponse.json({ success: true, message: "Product and associated assets deleted successfully." });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
