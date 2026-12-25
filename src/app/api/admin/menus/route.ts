export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { revalidateStorefrontPages } from "@/lib/theme-ads-sync";

const DEFAULT_HEADER_MENU = [
  { id: "m1", label: "Home", url: "/" },
  { id: "m2", label: "Sarees", url: "/shop?category=sarees" },
  { id: "m3", label: "Kurtis", url: "/shop?category=kurtis" },
  { id: "m4", label: "Aithrithi Lite", url: "/shop?category=aithrithi-lite" },
  { id: "m5", label: "Kanjivaram", url: "/shop?category=kanjivaram" },
  { id: "m6", label: "Collections", url: "/shop" },
  { id: "m7", label: "New Arrivals", url: "/shop?featured=true" },
  { id: "m8", label: "About Us", url: "/about" },
];

const DEFAULT_FOOTER_MENU = [
  { id: "f1", label: "About Our Brand", url: "/about" },
  { id: "f2", label: "Contact Us & Atelier", url: "/contact" },
  { id: "f3", label: "Track Consignment", url: "/track" },
  { id: "f4", label: "Shipping Policy", url: "/shipping-policy" },
  { id: "f5", label: "Returns & Exchanges", url: "/return-policy" },
  { id: "f6", label: "Privacy Policy", url: "/privacy-policy" },
  { id: "f7", label: "Terms of Service", url: "/terms" },
  { id: "f8", label: "Disclaimer", url: "/disclaimer" },
];

export async function GET() {
  try {
    const themeSetting = await prisma.storeThemeSetting.findFirst();
    let headerMenu = DEFAULT_HEADER_MENU;
    let footerMenu = DEFAULT_FOOTER_MENU;

    if (themeSetting?.socialLinksJson) {
      try {
        const parsed = JSON.parse(themeSetting.socialLinksJson);
        if (Array.isArray(parsed?.headerMenu) && parsed.headerMenu.length > 0) {
          headerMenu = parsed.headerMenu;
        }
        if (Array.isArray(parsed?.footerMenu) && parsed.footerMenu.length > 0) {
          footerMenu = parsed.footerMenu;
        }
      } catch (e) {}
    }

    return NextResponse.json({
      success: true,
      menus: [
        {
          id: "menu_main",
          name: "Main Header Navigation",
          handle: "main-menu",
          items: headerMenu,
        },
        {
          id: "menu_footer",
          name: "Footer Navigation Links",
          handle: "footer-menu",
          items: footerMenu,
        },
      ],
    });
  } catch (err: any) {
    console.error("GET /api/admin/menus error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { headerMenu, footerMenu } = body;

    const themeSetting = await prisma.storeThemeSetting.findFirst();

    let socialObj: any = {};
    if (themeSetting?.socialLinksJson) {
      try {
        socialObj = JSON.parse(themeSetting.socialLinksJson);
      } catch (e) {}
    }

    if (Array.isArray(headerMenu)) {
      socialObj.headerMenu = headerMenu;
    }
    if (Array.isArray(footerMenu)) {
      socialObj.footerMenu = footerMenu;
    }

    const finalSocialLinksJson = JSON.stringify(socialObj);

    if (themeSetting) {
      await prisma.storeThemeSetting.update({
        where: { id: themeSetting.id },
        data: {
          socialLinksJson: finalSocialLinksJson,
        },
      });
    } else {
      await prisma.storeThemeSetting.create({
        data: {
          socialLinksJson: finalSocialLinksJson,
        },
      });
    }

    // Also persist in StoreSetting for fast access
    await prisma.storeSetting.upsert({
      where: { key: "store_header_menu" },
      update: { value: JSON.stringify(headerMenu || []) },
      create: { key: "store_header_menu", value: JSON.stringify(headerMenu || []) },
    });

    await prisma.storeSetting.upsert({
      where: { key: "store_footer_menu" },
      update: { value: JSON.stringify(footerMenu || []) },
      create: { key: "store_footer_menu", value: JSON.stringify(footerMenu || []) },
    });

    revalidateStorefrontPages();

    return NextResponse.json({
      success: true,
      message: "Navigation and footer menus saved and synchronized successfully!",
    });
  } catch (err: any) {
    console.error("PUT /api/admin/menus error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
