export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  computeEffectiveProductPrice,
  computeShippingFee,
  parseFlatRateShippingConfig,
} from "@/lib/pricing";
import { sendOrderConfirmationEmail, sendMerchantNewOrderAlertEmail } from "@/lib/email-service";
import {
  sendOrderConfirmationWhatsApp,
  sendMerchantNewOrderAlertWhatsApp,
} from "@/lib/whatsapp-service";
import {
  activateMembershipFromPlan,
  findActiveMembershipForCustomer,
  getMembershipConfig,
  signCustomerCookieToken,
} from "@/lib/membership";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      billingAddress,
      items = [],
      paymentMethod = "COD",
      couponCode,
      subtotal,
      discount = 0,
      shippingFee = 0,
      total,
      notes,
    } = body;

    if (!customerEmail || !customerName || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Customer details and items are required." },
        { status: 400 }
      );
    }

    // 1. Validate payment method is enabled
    let gateway = null;
    try {
      gateway = await prisma.paymentGatewaySetting.findUnique({
        where: { provider: paymentMethod },
      });
    } catch (e) {}

    const isStandardChannel = ["COD", "BANK_TRANSFER", "RAZORPAY", "PHONEPE"].includes(paymentMethod);
    if (gateway && !gateway.isEnabled && !isStandardChannel) {
      return NextResponse.json(
        { success: false, error: `Payment method '${paymentMethod}' is currently disabled by store administration.` },
        { status: 400 }
      );
    }

    // 2. Generate collision-free unique order number
    const latestOrder = await prisma.order.findFirst({
      orderBy: { createdAt: "desc" },
      select: { orderNumber: true },
    });
    const lastNumMatch = latestOrder?.orderNumber?.match(/(\d{4,})$/);
    const nextSeq = lastNumMatch ? Number(lastNumMatch[1]) + 1 : 1001;
    const orderNumber = `ORD-2026-${Math.max(1001, nextSeq).toString().padStart(4, "0")}`;

    // 3. Upsert customer
    const customer = await prisma.storeCustomer.upsert({
      where: { email: customerEmail.trim().toLowerCase() },
      update: {
        name: customerName,
        phone: customerPhone,
      },
      create: {
        name: customerName,
        email: customerEmail.trim().toLowerCase(),
        phone: customerPhone,
      },
    });

    // 4. Authoritative server-side pricing resolution from live DB
    const membershipConfig = await getMembershipConfig();
    const membershipPlanMap = new Map(
      (membershipConfig.plans || []).filter((p) => p.isActive).map((p) => [p.id, p])
    );

    const productIds: string[] = Array.from(
      new Set<string>(
        items
          .filter((it: any) => !it?.isMembershipItem && !String(it?.productId || "").startsWith("membership:"))
          .map((it: any) => it?.productId)
          .filter((id: any): id is string => typeof id === "string" && id.length > 0)
      )
    );
    const dbProducts = productIds.length
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          include: { variants: true },
        })
      : [];
    const dbProductMap = new Map(dbProducts.map((p) => [p.id, p]));

    const purchasedMembershipPlans: any[] = [];
    const resolvedItems = items.map((it: any) => {
      if (it?.isMembershipItem || String(it?.productId || "").startsWith("membership:")) {
        const planId = it.membershipPlanId || String(it.productId || "").replace("membership:", "");
        const plan = membershipPlanMap.get(planId);
        if (plan) purchasedMembershipPlans.push(plan);
        const unitPrice = plan ? plan.price : parseFloat(it.price) || 0;
        return {
          productId: it.productId,
          variantId: null,
          title: plan?.name || it.title,
          variantTitle: plan ? `${plan.durationDays} Days VIP Pass` : it.variantTitle || "VIP Membership",
          sku: it.sku || `VIP-${planId}`,
          price: unitPrice,
          quantity: 1,
          total: unitPrice,
        };
      }

      const dbProd = dbProductMap.get(it.productId);
      const qty = Math.max(1, parseInt(it.quantity) || 1);
      let unitPrice = parseFloat(it.price) || 0;
      if (dbProd) {
        const matchedVariant = it.variantId
          ? dbProd.variants.find((v) => v.id === it.variantId) || null
          : null;
        const basePrice = computeEffectiveProductPrice(dbProd, matchedVariant, dbProd.variants);
        const comboDisc = it.isComboItem && Number(it.comboDiscountPercent) > 0 ? Number(it.comboDiscountPercent) : 0;
        unitPrice = comboDisc > 0 ? Math.round(basePrice * (1 - comboDisc / 100)) : basePrice;
      }
      return {
        productId: it.productId,
        variantId: it.variantId || null,
        title: dbProd?.title || it.title,
        variantTitle: it.variantTitle || null,
        sku: it.sku,
        price: unitPrice,
        quantity: qty,
        total: unitPrice * qty,
      };
    });

    const flatRateSetting = await prisma.shippingProviderSetting
      .findUnique({ where: { provider: "FLAT_RATE" } })
      .catch(() => null);
    const liveShippingConfig = parseFlatRateShippingConfig(flatRateSetting?.configJson);

    const activeMembership = await findActiveMembershipForCustomer({
      customerId: customer.id,
      email: customerEmail,
    });

    const serverSubtotal = resolvedItems.reduce((sum: number, it: any) => sum + it.total, 0);
    const nonMembershipSubtotal = resolvedItems
      .filter((it: any) => !String(it.productId || "").startsWith("membership:"))
      .reduce((sum: number, it: any) => sum + it.total, 0);
    const hasOnlyMembership = resolvedItems.length > 0 && nonMembershipSubtotal === 0;

    // Authoritative Member Extra Offer Discount + Coupon Discount
    const serverMemberDiscount =
      activeMembership.isMember && activeMembership.discountPercent > 0
        ? Math.round((nonMembershipSubtotal * activeMembership.discountPercent) / 100)
        : 0;
    const requestedCouponDiscount = Number(body.couponDiscount);
    const rawDiscount = Number.isFinite(requestedCouponDiscount)
      ? Math.max(0, requestedCouponDiscount) + serverMemberDiscount
      : Math.max(parseFloat(discount) || 0, serverMemberDiscount);
    const parsedDiscount = Math.min(rawDiscount, serverSubtotal);

    const parsedShippingFee = hasOnlyMembership
      ? 0
      : computeShippingFee(serverSubtotal, liveShippingConfig, {
          isMemberFreeShipping: activeMembership.isMember && activeMembership.freeShipping,
        });
    const serverTotal = Math.max(0, serverSubtotal - parsedDiscount + parsedShippingFee);
    const vipPriorityNote =
      activeMembership.isMember && activeMembership.prioritySupport
        ? `[VIP PRIORITY MEMBER · ${activeMembership.planName}${activeMembership.discountPercent > 0 ? ` · ${activeMembership.discountPercent}% Offer` : ""}${activeMembership.freeShipping ? " · Free Shipping" : ""}]`
        : null;

    // 5. Create Order & items in transaction
    const paymentStatus = paymentMethod === "COD" || paymentMethod === "BANK_TRANSFER" ? "PENDING" : "PAID";
    const initialStatus = paymentMethod === "COD" ? "CONFIRMED" : "PENDING";

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerId: customer.id,
        customerName,
        customerEmail: customerEmail.trim().toLowerCase(),
        customerPhone,
        shippingAddressJson: JSON.stringify(shippingAddress || {}),
        billingAddressJson: JSON.stringify(billingAddress || shippingAddress || {}),
        subtotal: serverSubtotal,
        discount: parsedDiscount,
        shippingFee: parsedShippingFee,
        total: serverTotal,
        couponCode: couponCode || null,
        orderStatus: initialStatus,
        paymentMethod,
        paymentStatus,
        transactionId: body.transactionId || null,
        customerNotes: notes || null,
        adminNotes: vipPriorityNote,
        items: {
          create: resolvedItems,
        },
      },
      include: { items: true },
    });

    // 5. Decrement inventory for physical products & activate any purchased membership plans
    for (const item of items) {
      if (item?.isMembershipItem || String(item?.productId || "").startsWith("membership:")) {
        continue;
      }
      if (item.variantId) {
        await prisma.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { decrement: parseInt(item.quantity) } },
        });
      }
      await prisma.product.update({
        where: { id: item.productId },
        data: { stockQuantity: { decrement: parseInt(item.quantity) } },
      });

      await prisma.inventoryLog.create({
        data: {
          productId: item.productId,
          variantId: item.variantId || null,
          changeAmount: -parseInt(item.quantity),
          resultingStock: 0, // audit snapshot
          reason: "ORDER_PLACED",
          notes: `Deducted for order ${orderNumber}`,
        },
      });
    }

    let activatedMembershipResult: any = null;
    if (purchasedMembershipPlans.length > 0) {
      const targetPlan = purchasedMembershipPlans[purchasedMembershipPlans.length - 1];
      activatedMembershipResult = await activateMembershipFromPlan({
        customer,
        plan: targetPlan,
        paymentMethod,
        transactionId: body.transactionId || orderNumber,
      });
    }

    // 6. Update coupon used count if used
    if (couponCode) {
      await prisma.coupon.updateMany({
        where: { code: couponCode },
        data: { usedCount: { increment: 1 } },
      });
    }

    // 7. Trigger automated Email & WhatsApp notifications (non-blocking)
    sendOrderConfirmationEmail(order).catch((err) =>
      console.error("[Email Automation] Order confirmation email dispatch failed:", err)
    );
    sendMerchantNewOrderAlertEmail(order).catch((err) =>
      console.error("[Email Automation] Merchant alert email dispatch failed:", err)
    );
    sendOrderConfirmationWhatsApp(order).catch((err) =>
      console.error("[WhatsApp Automation] Customer confirmation failed:", err)
    );
    sendMerchantNewOrderAlertWhatsApp(order).catch((err) =>
      console.error("[WhatsApp Automation] Merchant alert failed:", err)
    );

    // 8. Mark any matching abandoned checkout record as RECOVERED
    prisma.storeSetting
      .findUnique({ where: { key: "abandoned_checkouts_json" } })
      .then(async (rec) => {
        if (!rec?.value) return;
        const parsed = JSON.parse(rec.value);
        if (!Array.isArray(parsed)) return;
        const emailLower = customerEmail.trim().toLowerCase();
        let changed = false;
        const nextList = parsed.map((c: any) => {
          if (
            c.recoveryStatus !== "RECOVERED" &&
            ((c.customerEmail && c.customerEmail.toLowerCase() === emailLower) ||
              (customerPhone && c.customerPhone && c.customerPhone.replace(/\D/g, "") === customerPhone.replace(/\D/g, "")))
          ) {
            changed = true;
            return { ...c, recoveryStatus: "RECOVERED" };
          }
          return c;
        });
        if (changed) {
          await prisma.storeSetting.update({
            where: { key: "abandoned_checkouts_json" },
            data: { value: JSON.stringify(nextList) },
          });
        }
      })
      .catch(() => {});

    const response = NextResponse.json({
      success: true,
      message: `Order ${orderNumber} placed successfully!`,
      order,
      ...(activatedMembershipResult ? { membership: activatedMembershipResult.membership } : {}),
    });

    if (activatedMembershipResult) {
      const token = signCustomerCookieToken({
        id: customer.id,
        email: customer.email,
        name: customer.name,
        isGuest: false,
      });
      response.cookies.set({
        name: "customer_token",
        value: token,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (err: any) {
    console.error("Checkout submission error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to place order: " + err.message },
      { status: 500 }
    );
  }
}
