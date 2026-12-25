export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { revalidateStorefrontPages, syncAdsToThemeSlides } from "@/lib/theme-ads-sync";

const DEFAULT_ADS: any[] = [];

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const {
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

    const setting = await prisma.storeSetting.findUnique({
      where: { key: "ads_banners_json" },
    });

    let items: any[] = DEFAULT_ADS;
    if (setting?.value) {
      try {
        items = JSON.parse(setting.value);
      } catch (e) {}
    }

    let found = false;
    items = items.map((item) => {
      if (item.id === id) {
        found = true;
        return {
          ...item,
          title: title !== undefined ? String(title).trim() : (item.title || ""),
          link: link !== undefined ? link : item.link,
          description: description !== undefined ? description : item.description,
          imageUrl: imageUrl || item.imageUrl,
          mobileImageUrl: mobileImageUrl !== undefined ? mobileImageUrl : item.mobileImageUrl,
          titleImageUrl: titleImageUrl !== undefined ? titleImageUrl : item.titleImageUrl,
          desktopTitleConfig:
            desktopTitleConfig !== undefined ? desktopTitleConfig : item.desktopTitleConfig,
          mobileTitleConfig:
            mobileTitleConfig !== undefined ? mobileTitleConfig : item.mobileTitleConfig,
          titleShadow: titleShadow !== undefined ? Boolean(titleShadow) : item.titleShadow,
          position: position || item.position,
          isActive: isActive !== undefined ? Boolean(isActive) : item.isActive,
        };
      }
      return item;
    });

    if (!found) {
      items.unshift({
        id,
        title: typeof title === "string" ? title.trim() : "",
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
      });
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

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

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
