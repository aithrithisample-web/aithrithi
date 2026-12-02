export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { invalidateStorefrontCaches } from "@/lib/theme-cache";

const DEFAULT_ADS = [
  {
    id: "ad-1",
    title: "Festive Exclusive Collection 2026",
    link: "/shop?collection=festive",
    description: "Handcrafted luxury silhouettes with bespoke artisanal accents.",
    imageUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80",
    position: "HERO_BANNER",
    isActive: true,
  },
  {
    id: "ad-2",
    title: "Summer Chiffon & Pure Linen Edit",
    link: "/shop?category=apparel",
    description: "Breathable, lightweight fabrics crafted for effortless elegance.",
    imageUrl: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=80",
    position: "PROMO_MIDDLE",
    isActive: true,
  },
  {
    id: "ad-3",
    title: "Artisanal Jewelry & Accessories Spotlight",
    link: "/shop?category=jewelry",
    description: "Antique temple finish and contemporary minimal aesthetics.",
    imageUrl: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=80",
    position: "FOOTER_SPOTLIGHT",
    isActive: true,
  },
];

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, link, description, imageUrl, position, isActive } = body;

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
        position: position || "HERO_BANNER",
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      });
    }

    await prisma.storeSetting.upsert({
      where: { key: "ads_banners_json" },
      update: { value: JSON.stringify(items) },
      create: { key: "ads_banners_json", value: JSON.stringify(items) },
    });
    invalidateStorefrontCaches();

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
    invalidateStorefrontCaches();

    return NextResponse.json({ success: true, ads: items });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
