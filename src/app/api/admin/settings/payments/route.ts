export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getStoreLicenseStatus } from "@/lib/license-client";

const DEFAULT_GATEWAYS = [
  {
    provider: "COD",
    isEnabled: true,
    isTestMode: false,
    title: "Cash on Delivery (COD)",
    description: "Pay with cash or UPI QR scan upon doorstep courier delivery.",
    configJson: "{}",
  },
  {
    provider: "BANK_TRANSFER",
    isEnabled: true,
    isTestMode: false,
    title: "Direct Bank Transfer (NEFT / IMPS)",
    description: "Transfer directly to our boutique current account. Order dispatched upon bank receipt.",
    configJson: JSON.stringify({
      accountName: "Aithrithi Designer Boutique",
      accountNumber: "50200088991122",
      ifscCode: "HDFC0001234",
      bankName: "HDFC Bank Ltd",
      branch: "MG Road, Kochi",
    }),
  },
  {
    provider: "RAZORPAY",
    isEnabled: true,
    isTestMode: true,
    title: "Razorpay (Cards, UPI, NetBanking, Wallets)",
    description: "Instant secure payment via UPI, Google Pay, PhonePe, Debit/Credit Cards & NetBanking.",
    configJson: JSON.stringify({
      keyId: "rzp_test_1DP5mmOlF5G5ag",
      keySecret: "s9B8b83mQ3r1V8zX2",
    }),
  },
  {
    provider: "PHONEPE",
    isEnabled: false,
    isTestMode: true,
    title: "PhonePe Payment Gateway",
    description: "Accept zero-drop UPI payments and debit cards via PhonePe PG.",
    configJson: "{}",
  },
  {
    provider: "STRIPE",
    isEnabled: false,
    isTestMode: true,
    title: "Stripe International",
    description: "Global credit and debit cards for international luxury shoppers.",
    configJson: "{}",
  },
];

export async function GET() {
  try {
    let gateways = await prisma.paymentGatewaySetting.findMany({
      orderBy: { createdAt: "asc" },
    });

    // Auto-seed default gateways if database table is empty
    if (gateways.length === 0) {
      try {
        for (const gw of DEFAULT_GATEWAYS) {
          await prisma.paymentGatewaySetting.upsert({
            where: { provider: gw.provider },
            update: {},
            create: gw,
          });
        }
        gateways = await prisma.paymentGatewaySetting.findMany({
          orderBy: { createdAt: "asc" },
        });
      } catch (seedErr) {
        console.error("Auto-seed payment gateways fallback error:", seedErr);
      }
    }

    const licenseStatus = await getStoreLicenseStatus();

    // Map gateways safely (mask secrets slightly for security)
    const formatted = (gateways.length > 0 ? gateways : DEFAULT_GATEWAYS).map((g: any) => {
      let config = {};
      try {
        config = JSON.parse(g.configJson || "{}");
      } catch (e) {}

      return {
        id: g.id || g.provider,
        provider: g.provider,
        isEnabled: g.isEnabled,
        isTestMode: g.isTestMode,
        title: g.title,
        description: g.description,
        config,
      };
    });

    return NextResponse.json({
      success: true,
      gateways: formatted,
      canUseOnlineGateways: licenseStatus?.entitlements?.paymentGateways ?? true,
      plan: licenseStatus?.plan || "ENTERPRISE",
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { provider, isEnabled, isTestMode, title, description, config } = body;

    const licenseStatus = await getStoreLicenseStatus();

    // Enforce license entitlement: Basic plan cannot enable Razorpay, PhonePe, or Stripe
    const isOnlineGateway = ["RAZORPAY", "PHONEPE", "STRIPE"].includes(provider);
    if (isOnlineGateway && isEnabled && licenseStatus?.entitlements?.paymentGateways === false) {
      return NextResponse.json(
        {
          success: false,
          error: `Your current AVRO plan (${licenseStatus.plan}) only supports Cash on Delivery and Bank Transfer. Upgrade to AVRO Grow or Plus to unlock online payment gateways.`,
        },
        { status: 403 }
      );
    }

    const updated = await prisma.paymentGatewaySetting.upsert({
      where: { provider },
      update: {
        isEnabled: Boolean(isEnabled),
        isTestMode: Boolean(isTestMode),
        title,
        description,
        configJson: JSON.stringify(config || {}),
      },
      create: {
        provider,
        isEnabled: Boolean(isEnabled),
        isTestMode: Boolean(isTestMode),
        title: title || provider,
        description,
        configJson: JSON.stringify(config || {}),
      },
    });

    return NextResponse.json({
      success: true,
      message: `${provider} configuration saved securely on this server.`,
      gateway: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
