import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { invalidateStorefrontCaches } from "@/lib/theme-cache";

export function adBannerToHeroSlide(ad: any) {
  return {
    id: ad.id,
    mediaType: (ad.mediaType === "video" ? "video" : "image") as "image" | "video",
    mediaUrl: ad.imageUrl || "",
    mobileImageUrl: ad.mobileImageUrl || "",
    badge: ad.badge || "",
    title: ad.title || "",
    titleImageUrl: ad.titleImageUrl || "",
    desktopTitleConfig: ad.desktopTitleConfig || undefined,
    mobileTitleConfig: ad.mobileTitleConfig || undefined,
    titleShadow: ad.titleShadow !== undefined ? Boolean(ad.titleShadow) : true,
    subtitle: ad.description || "",
    ctaText: ad.ctaText || "Shop Collection",
    ctaLink: ad.link || "/shop",
    titlePosition: ad.titlePosition || undefined,
    showTitle: ad.showTitle,
    isActive: ad.isActive !== false,
  };
}

export function heroSlideToAdBanner(slide: any) {
  return {
    id: slide.id || `ad-${Date.now()}`,
    title: slide.title || "",
    link: slide.ctaLink || "/shop",
    description: slide.subtitle || "",
    imageUrl: slide.mediaUrl || "",
    mediaType: slide.mediaType === "video" ? "video" : "image",
    badge: slide.badge || "",
    ctaText: slide.ctaText || "Shop Collection",
    mobileImageUrl: slide.mobileImageUrl || "",
    titleImageUrl: slide.titleImageUrl || "",
    desktopTitleConfig: slide.desktopTitleConfig || undefined,
    mobileTitleConfig: slide.mobileTitleConfig || undefined,
    titleShadow: slide.titleShadow !== undefined ? Boolean(slide.titleShadow) : true,
    titlePosition: slide.titlePosition || undefined,
    showTitle: slide.showTitle,
    position: "HERO_BANNER",
    isActive: slide.isActive !== false,
  };
}

export function revalidateStorefrontPages() {
  invalidateStorefrontCaches();
  try {
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/about");
    revalidatePath("/contact");
  } catch {}
}

/**
 * Ads -> Theme Setting two-way sync:
 * Updates socialLinksJson.heroSlides whenever HERO_BANNER ads change.
 */
export async function syncAdsToThemeSlides(allAds: any[]) {
  try {
    const heroAds = (Array.isArray(allAds) ? allAds : []).filter(
      (ad) => (ad.position === "HERO_BANNER" || !ad.position) && ad.isActive !== false
    );
    const mappedSlides = heroAds.map(adBannerToHeroSlide);

    const themeSetting = await prisma.storeThemeSetting.findFirst();
    if (!themeSetting) return;

    let socialObj: any = {};
    if (themeSetting.socialLinksJson) {
      try {
        socialObj = JSON.parse(themeSetting.socialLinksJson);
      } catch {}
    }

    socialObj.heroSlides = mappedSlides;
    if (mappedSlides.length > 0) {
      if (mappedSlides[0]?.mobileImageUrl !== undefined) {
        socialObj.heroMobileImageUrl = mappedSlides[0].mobileImageUrl;
      }
      if (mappedSlides[0]?.titleImageUrl) {
        socialObj.heroTitleImageUrl = mappedSlides[0].titleImageUrl;
      }
      if (mappedSlides[0]?.desktopTitleConfig) {
        socialObj.heroTitleDesktop = mappedSlides[0].desktopTitleConfig;
      }
      if (mappedSlides[0]?.mobileTitleConfig) {
        socialObj.heroTitleMobile = mappedSlides[0].mobileTitleConfig;
      }
      if (mappedSlides[0]?.titleShadow !== undefined) {
        socialObj.heroTitleShadow = mappedSlides[0].titleShadow;
      }
    }

    await prisma.storeThemeSetting.update({
      where: { id: themeSetting.id },
      data: {
        socialLinksJson: JSON.stringify(socialObj),
        ...(mappedSlides.length > 0 && mappedSlides[0]?.mediaUrl
          ? { bannerImageUrl: mappedSlides[0].mediaUrl }
          : {}),
      },
    });
  } catch (err) {
    console.error("[syncAdsToThemeSlides] failed:", err);
  }
}

/**
 * Theme Editor -> Ads Setting two-way sync:
 * Updates HERO_BANNER entries inside ads_banners_json whenever Theme Editor saves heroSlides,
 * while preserving non-hero promotional banners (PROMO_MIDDLE, FOOTER_SPOTLIGHT, etc.).
 */
export async function syncThemeSlidesToAds(heroSlides: any[]) {
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { key: "ads_banners_json" },
    });

    let existingAds: any[] = [];
    if (setting?.value) {
      try {
        const parsed = JSON.parse(setting.value);
        if (Array.isArray(parsed)) existingAds = parsed;
      } catch {}
    }

    const nonHeroAds = existingAds.filter(
      (ad) => ad.position && ad.position !== "HERO_BANNER"
    );
    const syncedHeroAds = (Array.isArray(heroSlides) ? heroSlides : [])
      .filter((s) => s && (s.mediaUrl || s.titleImageUrl))
      .map(heroSlideToAdBanner);

    const mergedAds = [...syncedHeroAds, ...nonHeroAds];

    await prisma.storeSetting.upsert({
      where: { key: "ads_banners_json" },
      update: { value: JSON.stringify(mergedAds) },
      create: { key: "ads_banners_json", value: JSON.stringify(mergedAds) },
    });
  } catch (err) {
    console.error("[syncThemeSlidesToAds] failed:", err);
  }
}
