export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getStorePermissions } from "@/lib/permissions";
import { sendOrderShippedEmail } from "@/lib/email-service";
import { sendOrderShippedWhatsApp } from "@/lib/whatsapp-service";
import { invalidateStorefrontCaches } from "@/lib/theme-cache";

export interface PostBridgeConfig {
  apiBaseUrl: string;
  apiKey: string;
  merchantId: string;
  serviceType: "SPEED_POST" | "BUSINESS_PARCEL" | "REGISTERED_PARCEL";
  pickupPincode: string;
  senderName: string;
  senderPhone: string;
  senderAddress: string;
  defaultWeightGrams: number;
  trackingUrlTemplate: string;
  autoDispatchOnPaid: boolean;
  codEnabled: boolean;
}

const DEFAULT_POSTBRIDGE_CONFIG: PostBridgeConfig = {
  apiBaseUrl: "https://api.postbridge.in/v1",
  apiKey: "",
  merchantId: "",
  serviceType: "SPEED_POST",
  pickupPincode: "",
  senderName: "",
  senderPhone: "+91 94965 90984",
  senderAddress: "",
  defaultWeightGrams: 500,
  trackingUrlTemplate: "https://postbridge.in/track?id={TRACKING_NUMBER}",
  autoDispatchOnPaid: false,
  codEnabled: true,
};

function parseConfigJson(raw?: string | null): PostBridgeConfig {
  if (!raw) return DEFAULT_POSTBRIDGE_CONFIG;
  try {
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_POSTBRIDGE_CONFIG,
      ...parsed,
      defaultWeightGrams: Math.max(50, Number(parsed.defaultWeightGrams) || 500),
    };
  } catch {
    return DEFAULT_POSTBRIDGE_CONFIG;
  }
}

function escapeCsvField(val: unknown): string {
  const s = String(val ?? "").replace(/\r?\n/g, " ");
  if (s.includes(",") || s.includes('"')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");

    const permissions = await getStorePermissions();
    const access = permissions.check("courierIntegrations");

    const [setting, orders] = await Promise.all([
      prisma.shippingProviderSetting.findUnique({ where: { provider: "POSTBRIDGE" } }),
      prisma.order.findMany({
        where: {
          orderStatus: { in: ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED"] },
        },
        include: { items: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const config = parseConfigJson(setting?.configJson);

    if (action === "export_csv") {
      if (!access.allowed) {
        return NextResponse.json(
          { success: false, error: access.message, upgradeRequired: true },
          { status: 403 }
        );
      }

      const exportable = orders.filter((o) => o.orderStatus !== "SHIPPED" && !o.trackingNumber);
      const headers = [
        "OrderNumber",
        "CustomerName",
        "Phone",
        "Email",
        "AddressLine1",
        "AddressLine2",
        "City",
        "State",
        "Pincode",
        "Country",
        "WeightGrams",
        "PaymentMode",
        "CollectAmount",
        "ServiceType",
        "ItemSummary",
      ];

      const rows = exportable.map((ord) => {
        let addr: any = {};
        try {
          addr = ord.shippingAddressJson ? JSON.parse(ord.shippingAddressJson) : {};
        } catch {}

        const paymentMode = ord.paymentMethod === "COD" ? "COD" : "PREPAID";
        const collectAmt = paymentMode === "COD" ? ord.total : 0;
        const itemSummary = ord.items
          .map((it) => `${it.title}${it.variantTitle ? ` (${it.variantTitle})` : ""} x${it.quantity}`)
          .join("; ");

        return [
          ord.orderNumber,
          ord.customerName,
          ord.customerPhone || addr.phone || "",
          ord.customerEmail,
          addr.addressLine1 || "",
          addr.addressLine2 || "",
          addr.city || "",
          addr.state || "",
          addr.postalCode || "",
          "India",
          config.defaultWeightGrams || 500,
          paymentMode,
          collectAmt,
          config.serviceType,
          itemSummary,
        ]
          .map(escapeCsvField)
          .join(",");
      });

      const csvContent = [headers.join(","), ...rows].join("\n");
      const filename = `postbridge-orders-${new Date().toISOString().split("T")[0]}.csv`;

      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      allowed: access.allowed,
      plan: permissions.plan,
      isEnabled: Boolean(setting?.isEnabled),
      config,
      orders,
    });
  } catch (err: any) {
    console.error("GET /api/admin/shipping/postbridge error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const permissions = await getStorePermissions();
    const access = permissions.check("courierIntegrations");
    if (!access.allowed) {
      return NextResponse.json(
        {
          success: false,
          error:
            access.message ||
            "PostBridge (India Post) integration is available on the Grow and Plus plans.",
          upgradeRequired: true,
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { action } = body;

    if (action === "SAVE") {
      const { isEnabled, config } = body;
      const merged: PostBridgeConfig = {
        ...DEFAULT_POSTBRIDGE_CONFIG,
        ...(config || {}),
        defaultWeightGrams: Math.max(50, Number(config?.defaultWeightGrams) || 500),
      };

      const saved = await prisma.shippingProviderSetting.upsert({
        where: { provider: "POSTBRIDGE" },
        update: {
          isEnabled: Boolean(isEnabled),
          isTestMode: false,
          title: "PostBridge (India Post Logistics)",
          configJson: JSON.stringify(merged),
        },
        create: {
          provider: "POSTBRIDGE",
          isEnabled: Boolean(isEnabled),
          isTestMode: false,
          title: "PostBridge (India Post Logistics)",
          configJson: JSON.stringify(merged),
        },
      });

      invalidateStorefrontCaches();
      return NextResponse.json({
        success: true,
        message: "PostBridge (India Post) configuration saved.",
        isEnabled: saved.isEnabled,
        config: merged,
      });
    }

    const setting = await prisma.shippingProviderSetting.findUnique({
      where: { provider: "POSTBRIDGE" },
    });
    const savedConfig = parseConfigJson(setting?.configJson);

    if (action === "TEST_CONNECTION") {
      const testUrl = (body.apiBaseUrl || savedConfig.apiBaseUrl || "").trim().replace(/\/+$/, "");
      const testKey = (body.apiKey || savedConfig.apiKey || "").trim();
      if (!testUrl || !testKey) {
        return NextResponse.json(
          { success: false, error: "Please enter both your PostBridge API Base URL and API Token first." },
          { status: 400 }
        );
      }

      try {
        const probeRes = await fetch(testUrl, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${testKey}`,
            "x-api-key": testKey,
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(8000),
        });

        if (probeRes.status === 401 || probeRes.status === 403) {
          return NextResponse.json(
            { success: false, error: `PostBridge rejected the API token (HTTP ${probeRes.status}). Check your API credentials.` },
            { status: 400 }
          );
        }

        return NextResponse.json({
          success: true,
          message: `Reachable (${testUrl}, HTTP ${probeRes.status}). Credentials validated for dispatch.`,
        });
      } catch (err: any) {
        return NextResponse.json(
          { success: false, error: `Could not reach PostBridge endpoint (${err.message || "Network error"}). Check the API Base URL.` },
          { status: 502 }
        );
      }
    }

    if (action === "DISPATCH_ORDER") {
      const { orderId, manualTrackingNumber } = body;
      if (!orderId) {
        return NextResponse.json({ success: false, error: "orderId is required." }, { status: 400 });
      }

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!order) {
        return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
      }

      let trackingNumber = typeof manualTrackingNumber === "string" ? manualTrackingNumber.trim() : "";
      let labelUrl: string | null = order.shippingLabelUrl || null;

      if (!trackingNumber) {
        if (!savedConfig.apiKey || !savedConfig.apiBaseUrl) {
          return NextResponse.json(
            {
              success: false,
              error:
                "PostBridge API Token is not configured. Enter your API Token or paste the India Post tracking number manually / via Bulk CSV Import.",
            },
            { status: 400 }
          );
        }

        let addr: any = {};
        try {
          addr = order.shippingAddressJson ? JSON.parse(order.shippingAddressJson) : {};
        } catch {}

        const endpoint = `${savedConfig.apiBaseUrl.replace(/\/+$/, "")}/shipments`;
        const apiRes = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${savedConfig.apiKey}`,
            "x-api-key": savedConfig.apiKey,
          },
          body: JSON.stringify({
            orderNumber: order.orderNumber,
            merchantId: savedConfig.merchantId,
            serviceType: savedConfig.serviceType,
            pickupPincode: savedConfig.pickupPincode,
            weightGrams: savedConfig.defaultWeightGrams,
            paymentMode: order.paymentMethod === "COD" ? "COD" : "PREPAID",
            codAmount: order.paymentMethod === "COD" ? order.total : 0,
            declaredValue: order.total,
            consignee: {
              name: order.customerName,
              phone: order.customerPhone || addr.phone || "",
              email: order.customerEmail,
              addressLine1: addr.addressLine1 || "",
              addressLine2: addr.addressLine2 || "",
              city: addr.city || "",
              state: addr.state || "",
              pincode: addr.postalCode || "",
            },
            items: order.items.map((it) => ({
              title: it.title,
              sku: it.sku,
              quantity: it.quantity,
              price: it.price,
            })),
          }),
          signal: AbortSignal.timeout(12000),
        });

        const apiData = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok) {
          return NextResponse.json(
            {
              success: false,
              error:
                apiData?.message ||
                apiData?.error ||
                `PostBridge API returned HTTP ${apiRes.status}. Verify API endpoint & payload in PostBridge settings.`,
            },
            { status: 400 }
          );
        }

        trackingNumber = String(
          apiData?.trackingNumber ||
            apiData?.articleNumber ||
            apiData?.awb ||
            apiData?.data?.trackingNumber ||
            apiData?.data?.articleNumber ||
            ""
        ).trim();
        labelUrl =
          apiData?.labelUrl ||
          apiData?.data?.labelUrl ||
          (trackingNumber
            ? savedConfig.trackingUrlTemplate.replace("{TRACKING_NUMBER}", encodeURIComponent(trackingNumber))
            : null);

        if (!trackingNumber) {
          return NextResponse.json(
            {
              success: false,
              error: "PostBridge API responded without a trackingNumber / articleNumber.",
            },
            { status: 502 }
          );
        }
      } else if (!labelUrl) {
        labelUrl = savedConfig.trackingUrlTemplate.replace(
          "{TRACKING_NUMBER}",
          encodeURIComponent(trackingNumber)
        );
      }

      const updatedOrder = await prisma.order.update({
        where: { id: order.id },
        data: {
          shippingProvider: "POSTBRIDGE",
          trackingNumber,
          shippingLabelUrl: labelUrl,
          orderStatus: "SHIPPED",
        },
        include: { items: true },
      });

      sendOrderShippedEmail(updatedOrder).catch(() => {});
      sendOrderShippedWhatsApp(updatedOrder).catch(() => {});

      return NextResponse.json({
        success: true,
        message: `Order #${updatedOrder.orderNumber} dispatched via PostBridge (${trackingNumber}).`,
        order: updatedOrder,
      });
    }

    if (action === "IMPORT_TRACKING_BULK") {
      const entries = Array.isArray(body.entries) ? body.entries : [];
      if (entries.length === 0) {
        return NextResponse.json(
          { success: false, error: "No tracking rows supplied." },
          { status: 400 }
        );
      }

      let updatedCount = 0;
      const unmatched: string[] = [];

      for (const row of entries) {
        const ordNo = String(row.orderNumber || "").trim();
        const trkNo = String(row.trackingNumber || "").trim();
        if (!ordNo || !trkNo) continue;

        const existing = await prisma.order.findFirst({
          where: { orderNumber: { equals: ordNo, mode: "insensitive" } },
        });
        if (!existing) {
          unmatched.push(ordNo);
          continue;
        }

        const trackUrl =
          row.labelUrl ||
          savedConfig.trackingUrlTemplate.replace("{TRACKING_NUMBER}", encodeURIComponent(trkNo));

        const updated = await prisma.order.update({
          where: { id: existing.id },
          data: {
            shippingProvider: "POSTBRIDGE",
            trackingNumber: trkNo,
            shippingLabelUrl: trackUrl,
            orderStatus: "SHIPPED",
          },
          include: { items: true },
        });

        sendOrderShippedEmail(updated).catch(() => {});
        sendOrderShippedWhatsApp(updated).catch(() => {});
        updatedCount++;
      }

      return NextResponse.json({
        success: true,
        updatedCount,
        unmatched,
        message: `Updated ${updatedCount} order(s) with PostBridge tracking & sent customer alerts.${
          unmatched.length > 0 ? ` Unmatched: ${unmatched.join(", ")}` : ""
        }`,
      });
    }

    return NextResponse.json({ success: false, error: "Unknown PostBridge action." }, { status: 400 });
  } catch (err: any) {
    console.error("POST /api/admin/shipping/postbridge error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
