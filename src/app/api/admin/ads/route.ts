export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { revalidateStorefrontPages, syncAdsToThemeSlides } from "@/lib/theme-ads-sync";

const DEFAULT_ADS: any[] = [];

export async function GET() {
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { key: "ads_banners_json" },
    });

    let items = DEFAULT_ADS;
    if (setting?.value) {
      try {
        items = JSON.parse(setting.value);
      } catch (e) {}
    }

    return NextResponse.json({ success: true, ads: items });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      id,
      title,
      link,
      description,
      imageUrl,
      mobileImageUrl,
      titleImageUrl,
      desktopTitleConfig,
      mobileTitleConfig,
      titleShadow,
      position,
      isActive,
    } = body;
    const normalizedTitle = typeof title === "string" ? title.trim() : "";

    const setting = await prisma.storeSetting.findUnique({
      where: { key: "ads_banners_json" },
    });

    let items: any[] = DEFAULT_ADS;
    if (setting?.value) {
      try {
        items = JSON.parse(setting.value);
      } catch (e) {}
    }

    if (id) {
      items = items.map((item) =>
        item.id === id
          ? {
              ...item,
              title: title !== undefined ? normalizedTitle : (item.title || ""),
              link: link || "/shop",
              description: description || "",
              imageUrl: imageUrl || item.imageUrl,
              mobileImageUrl: mobileImageUrl !== undefined ? mobileImageUrl : item.mobileImageUrl,
              titleImageUrl: titleImageUrl !== undefined ? titleImageUrl : item.titleImageUrl,
              desktopTitleConfig:
                desktopTitleConfig !== undefined ? desktopTitleConfig : item.desktopTitleConfig,
              mobileTitleConfig:
                mobileTitleConfig !== undefined ? mobileTitleConfig : item.mobileTitleConfig,
              titleShadow: titleShadow !== undefined ? Boolean(titleShadow) : item.titleShadow,
              position: position || "HERO_BANNER",
              isActive: isActive !== undefined ? Boolean(isActive) : true,
            }
          : item
      );
    } else {
      const newItem = {
        id: `ad-${Date.now()}`,
        title: normalizedTitle,
        link: link || "/shop",
        description: description || "",
        imageUrl: imageUrl || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80",
        mobileImageUrl: mobileImageUrl || "",
        titleImageUrl: titleImageUrl || "",
        desktopTitleConfig: desktopTitleConfig || undefined,
        mobileTitleConfig: mobileTitleConfig || undefined,
        titleShadow: titleShadow !== undefined ? Boolean(titleShadow) : true,
        position: position || "HERO_BANNER",
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      };
      items.unshift(newItem);
    }

    await prisma.storeSetting.upsert({
      where: { key: "ads_banners_json" },
      update: { value: JSON.stringify(items) },
      create: { key: "ads_banners_json", value: JSON.stringify(items) },
    });
    await syncAdsToThemeSlides(items);
    revalidateStorefrontPages();

    return NextResponse.json({ success: true, ads: items });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  return POST(req);
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Ad ID required" }, { status: 400 });
    }

    const setting = await prisma.storeSetting.findUnique({
      where: { key: "ads_banners_json" },
    });

    let items: any[] = DEFAULT_ADS;
    if (setting?.value) {
      try {
        items = JSON.parse(setting.value);
      } catch (e) {}
    }

    items = items.filter((item) => item.id !== id);

    await prisma.storeSetting.upsert({
      where: { key: "ads_banners_json" },
      update: { value: JSON.stringify(items) },
      create: { key: "ads_banners_json", value: JSON.stringify(items) },
    });
    await syncAdsToThemeSlides(items);
    revalidateStorefrontPages();

    return NextResponse.json({ success: true, ads: items });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
