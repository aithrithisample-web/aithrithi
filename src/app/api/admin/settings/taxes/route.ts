export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { invalidateStoreThemeCache } from "@/lib/theme-cache";

export async function GET() {
  try {
    const themeSetting = await prisma.storeThemeSetting.findFirst();
    let taxConfig: any = {};

    if (themeSetting?.socialLinksJson) {
      try {
        const parsed = JSON.parse(themeSetting.socialLinksJson);
        if (parsed.taxConfig) {
          taxConfig = parsed.taxConfig;
        } else if (parsed.enableTax !== undefined) {
          taxConfig.enableTax = parsed.enableTax;
        }
      } catch (e) {}
    }

    return NextResponse.json({
      success: true,
      settings: {
        enableTax: Boolean(taxConfig.enableTax === true),
        gstin: themeSetting?.taxId || taxConfig.gstin || "",
        pricesIncludeGst: taxConfig.pricesIncludeGst ?? true,
        chargeShippingGst: taxConfig.chargeShippingGst ?? false,
        defaultHsnCode: taxConfig.defaultHsnCode || "61091000",
        defaultGstRate: taxConfig.defaultGstRate || "18",
      },
    });
  } catch (err: any) {
    console.error("GET /api/admin/settings/taxes error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      enableTax,
      gstin,
      pricesIncludeGst,
      chargeShippingGst,
      defaultHsnCode,
      defaultGstRate,
    } = body;

    const themeSetting = await prisma.storeThemeSetting.findFirst();

    let socialObj: any = {};
    if (themeSetting?.socialLinksJson) {
      try {
        socialObj = JSON.parse(themeSetting.socialLinksJson);
      } catch (e) {}
    }

    socialObj.enableTax = Boolean(enableTax);
    socialObj.taxConfig = {
      enableTax: Boolean(enableTax),
      gstin: gstin || "",
      pricesIncludeGst: Boolean(pricesIncludeGst),
      chargeShippingGst: Boolean(chargeShippingGst),
      defaultHsnCode: defaultHsnCode || "61091000",
      defaultGstRate: defaultGstRate || "18",
    };

    const finalSocialLinksJson = JSON.stringify(socialObj);

    if (themeSetting) {
      await prisma.storeThemeSetting.update({
        where: { id: themeSetting.id },
        data: {
          taxId: gstin !== undefined ? gstin : themeSetting.taxId,
          socialLinksJson: finalSocialLinksJson,
        },
      });
    } else {
      await prisma.storeThemeSetting.create({
        data: {
          taxId: gstin || "",
          socialLinksJson: finalSocialLinksJson,
        },
      });
    }

    // Also persist in StoreSetting table for system-wide access
    await prisma.storeSetting.upsert({
      where: { key: "enable_tax" },
      update: { value: enableTax ? "true" : "false" },
      create: { key: "enable_tax", value: enableTax ? "true" : "false" },
    });

    invalidateStoreThemeCache();

    return NextResponse.json({
      success: true,
      message: "Tax settings updated successfully",
    });
  } catch (err: any) {
    console.error("PUT /api/admin/settings/taxes error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
