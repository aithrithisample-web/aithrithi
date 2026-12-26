export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  computeEffectiveProductPrice,
  parseFlatRateShippingConfig,
} from "@/lib/pricing";
import {
  extractCustomerFromRequest,
  findActiveMembershipForCustomer,
  getMembershipConfig,
} from "@/lib/membership";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    const sessionCustomer = extractCustomerFromRequest(req);
    const lookupEmail =
      typeof body?.customerEmail === "string" && body.customerEmail.trim()
        ? body.customerEmail.trim().toLowerCase()
        : sessionCustomer?.email;

    const [flatRateSetting, membership, membershipConfig] = await Promise.all([
      prisma.shippingProviderSetting
        .findUnique({ where: { provider: "FLAT_RATE" } })
        .catch(() => null),
      findActiveMembershipForCustomer({
        customerId: sessionCustomer?.id,
        email: lookupEmail,
      }),
      getMembershipConfig(),
    ]);
    const shippingConfig = parseFlatRateShippingConfig(flatRateSetting?.configJson);

    if (rawItems.length === 0) {
      return NextResponse.json({ success: true, items: [], shippingConfig, membership });
    }

    const membershipPlanMap = new Map(
      (membershipConfig.plans || []).filter((p) => p.isActive).map((p) => [p.id, p])
    );

    const productIds: string[] = Array.from(
      new Set<string>(
        rawItems
          .filter((it: any) => !it?.isMembershipItem && !String(it?.productId || "").startsWith("membership:"))
          .map((it: any) => it?.productId)
          .filter((id: any): id is string => typeof id === "string" && id.length > 0)
      )
    );

    if (productIds.length === 0) {
      const onlyMembershipSynced = rawItems.map((item: any) => {
        if (item?.isMembershipItem || String(item?.productId || "").startsWith("membership:")) {
          const planId = item.membershipPlanId || String(item.productId || "").replace("membership:", "");
          const plan = membershipPlanMap.get(planId);
          if (plan) {
            return {
              ...item,
              title: plan.name,
              variantTitle: `${plan.durationDays} Days VIP Pass`,
              price: plan.price,
              quantity: 1,
            };
          }
        }
        return item;
      });
      return NextResponse.json({ success: true, items: onlyMembershipSynced, shippingConfig, membership });
    }

    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        title: true,
        sku: true,
        regularPrice: true,
        salePrice: true,
        stockQuantity: true,
        comboDiscountPercent: true,
        variants: {
          select: {
            id: true,
            title: true,
            sku: true,
            price: true,
            stockQuantity: true,
          },
        },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    const syncedItems = rawItems.map((item: any) => {
      if (item?.isMembershipItem || String(item?.productId || "").startsWith("membership:")) {
        const planId = item.membershipPlanId || String(item.productId || "").replace("membership:", "");
        const plan = membershipPlanMap.get(planId);
        if (plan) {
          return {
            ...item,
            title: plan.name,
            variantTitle: `${plan.durationDays} Days VIP Pass`,
            price: plan.price,
            quantity: 1,
          };
        }
        return item;
      }
      const prod = productMap.get(item.productId);
      if (!prod) return item;

      const matchedVariant = item.variantId
        ? prod.variants.find((v) => v.id === item.variantId) || null
        : null;

      const unitBasePrice = computeEffectiveProductPrice(
        prod,
        matchedVariant,
        prod.variants
      );

      const comboDiscount =
        item.isComboItem && Number(item.comboDiscountPercent) > 0
          ? Number(item.comboDiscountPercent)
          : 0;
      const finalPrice =
        comboDiscount > 0
          ? Math.round(unitBasePrice * (1 - comboDiscount / 100))
          : unitBasePrice;

      return {
        ...item,
        title: prod.title,
        variantTitle: matchedVariant ? matchedVariant.title : item.variantTitle ?? null,
        sku: matchedVariant?.sku || prod.sku || item.sku,
        price: finalPrice,
      };
    });

    return NextResponse.json({ success: true, items: syncedItems, shippingConfig, membership });
  } catch (err: any) {
    console.error("POST /api/store/cart-sync error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to sync cart prices." },
      { status: 500 }
    );
  }
}
