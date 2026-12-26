export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { enforceApiFeatureAccess } from "@/lib/permissions";
import { invalidateStoreThemeCache } from "@/lib/theme-cache";
import {
  adBannerToHeroSlide,
  revalidateStorefrontPages,
  syncThemeSlidesToAds,
} from "@/lib/theme-ads-sync";

export async function GET() {
  try {
    let themeSetting = await prisma.storeThemeSetting.findFirst();
    if (!themeSetting) {
      themeSetting = await prisma.storeThemeSetting.create({
        data: {
          activeTheme: "AITHRITHI_PRO_COUTURE",
          brandName: "Aithrithi.in",
          primaryColor: "#58111A",
          accentColor: "#DEB660",
          fontFamily: "'Poppins', 'Jost', sans-serif",
          bannerHeadline: "The Art of Kerala Designer Couture",
          bannerSubheadline: "By Devika · Handcrafted pure tussar silks, artisanal sarees, and festive designer kurtis tailored for timeless royalty.",
          bannerImageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=2400&q=95",
          announcementBarText: "✦ Complimentary Express Shipping Across India · 100% Authentic Handcrafted Designer Couture · International Shipping Available ✦",
          showAnnouncementBar: false,
          socialLinksJson: JSON.stringify({
            backgroundColor: "#FFFFFF",
            cardBg: "#FFFFFF",
            textColor: "#191919",
            textMuted: "#878787",
            headerBg: "#FFFFFF",
            footerBg: "#222222",
            buttonRadius: "rounded-none",
            badgeRadius: "rounded-none",
            heroBadge: "AITHRITHI.IN · BY DEVIKA",
            headlineHighlight: "Couture.",
            ctaPrimary: "SHOP NOW",
            ctaSecondary: "EXPLORE COLLECTIONS",
            announcementBg: "#58111A",
            announcementTextColor: "#FFFFFF",
            showTrustBadges: false,
            trustBadges: [
              { title: "Artisanal Heritage", subtitle: "Handcrafted by generational master artisans", icon: "award" },
              { title: "Pure Handloom Luxury", subtitle: "Ethically spun mulmul, tussar silks & organic dyes", icon: "heart" },
              { title: "Complimentary Express Delivery", subtitle: "Fast doorstep delivery across India", icon: "truck" },
              { title: "Effortless 7-Day Exchange", subtitle: "Doorstep pickup supported by style concierge", icon: "refresh" },
            ],
            customThemes: [],
          }),
        },
      });
    }

    let customThemes: any[] = [];
    let heroSlides: any[] = [];
    let trustBadges: any[] = [];
    let showTrustBadges: boolean = true;
    let parsedSocial: any = {};
    if (themeSetting?.socialLinksJson) {
      try {
        parsedSocial = JSON.parse(themeSetting.socialLinksJson);
        if (Array.isArray(parsedSocial?.customThemes)) {
          customThemes = parsedSocial.customThemes;
        }
        if (Array.isArray(parsedSocial?.heroSlides)) {
          heroSlides = parsedSocial.heroSlides;
        }
        if (Array.isArray(parsedSocial?.trustBadges)) {
          trustBadges = parsedSocial.trustBadges;
        }
        if (parsedSocial?.showTrustBadges !== undefined) {
          showTrustBadges = parsedSocial.showTrustBadges;
        }
      } catch (e) {}
    }

    // Load live storefront banners, menus, categories & products for true two-way sync
    const [storeSettingsRows, liveCategories, liveProducts] = await Promise.all([
      prisma.storeSetting
        .findMany({
          where: { key: { in: ["ads_banners_json", "store_header_menu", "store_footer_menu"] } },
        })
        .catch(() => []),
      prisma.category
        .findMany({
          where: { isActive: true, parentId: null },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true, name: true, slug: true, image: true },
          take: 8,
        })
        .catch(() => []),
      prisma.product
        .findMany({
          where: { status: "PUBLISHED" },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            slug: true,
            regularPrice: true,
            salePrice: true,
            stockQuantity: true,
            featured: true,
            images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
          },
          take: 8,
        })
        .catch(() => []),
    ]);

    const settingsMap = new Map(storeSettingsRows.map((r) => [r.key, r.value]));
    let promoAds: any[] = [];
    const adsJsonRaw = settingsMap.get("ads_banners_json");
    if (adsJsonRaw) {
      try {
        const parsedAds = JSON.parse(adsJsonRaw);
        if (Array.isArray(parsedAds)) {
          const heroAds = parsedAds.filter(
            (ad: any) => (ad.position === "HERO_BANNER" || !ad.position) && ad.isActive !== false
          );
          promoAds = parsedAds.filter(
            (ad: any) => (ad.position === "PROMO_MIDDLE" || ad.position === "FOOTER_SPOTLIGHT") && ad.isActive !== false
          );
          if (heroAds.length > 0) {
            heroSlides = heroAds.map(adBannerToHeroSlide);
          }
        }
      } catch {}
    }

    let headerMenu: any[] = Array.isArray(parsedSocial?.headerMenu) ? parsedSocial.headerMenu : [];
    let footerMenu: any[] = Array.isArray(parsedSocial?.footerMenu) ? parsedSocial.footerMenu : [];
    try {
      const hm = settingsMap.get("store_header_menu");
      if (hm && headerMenu.length === 0) headerMenu = JSON.parse(hm);
    } catch {}
    try {
      const fm = settingsMap.get("store_footer_menu");
      if (fm && footerMenu.length === 0) footerMenu = JSON.parse(fm);
    } catch {}

    const normalizeMenuItems = (items: any[]) =>
      (Array.isArray(items) ? items : []).map((m: any) => ({
        ...m,
        label: m?.label || "",
        url: m?.url || m?.href || "/",
        href: m?.href || m?.url || "/",
      }));

    headerMenu = normalizeMenuItems(headerMenu);
    footerMenu = normalizeMenuItems(footerMenu);

    const syncedMobileBg =
      (heroSlides.length > 0 && heroSlides[0]?.mobileImageUrl) || parsedSocial?.heroMobileImageUrl || "";
    const syncedDesktopBg =
      (heroSlides.length > 0 && heroSlides[0]?.mediaUrl) || themeSetting.bannerImageUrl || "";
    const syncedTitlePng =
      (heroSlides.length > 0 && heroSlides[0]?.titleImageUrl) || parsedSocial?.heroTitleImageUrl || "";
    const syncedTitleDesktop =
      (heroSlides.length > 0 && heroSlides[0]?.desktopTitleConfig) || parsedSocial?.heroTitleDesktop;
    const syncedTitleMobile =
      (heroSlides.length > 0 && heroSlides[0]?.mobileTitleConfig) || parsedSocial?.heroTitleMobile;

    // Keep merged theme.socialLinksJson synchronized with live heroSlides & menus when returned to Editor
    const syncedSocialLinksJson = JSON.stringify({
      ...parsedSocial,
      heroSlides,
      ...(syncedMobileBg ? { heroMobileImageUrl: syncedMobileBg } : {}),
      ...(syncedTitlePng ? { heroTitleImageUrl: syncedTitlePng } : {}),
      ...(syncedTitleDesktop ? { heroTitleDesktop: syncedTitleDesktop } : {}),
      ...(syncedTitleMobile ? { heroTitleMobile: syncedTitleMobile } : {}),
      ...(!parsedSocial?.supportEmail && themeSetting.supportEmail ? { supportEmail: themeSetting.supportEmail } : {}),
      ...(!parsedSocial?.whatsappNumber && themeSetting.supportPhone ? { whatsappNumber: themeSetting.supportPhone } : {}),
      ...(headerMenu.length > 0 ? { headerMenu } : {}),
      ...(footerMenu.length > 0 ? { footerMenu } : {}),
    });

    return NextResponse.json({
      success: true,
      theme: {
        ...themeSetting,
        bannerImageUrl: syncedDesktopBg,
        socialLinksJson: syncedSocialLinksJson,
      },
      customThemes,
      heroSlides,
      trustBadges,
      showTrustBadges,
      liveCatalog: {
        categories: liveCategories,
        products: liveProducts,
        promoAds,
        headerMenu,
        footerMenu,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const access = await enforceApiFeatureAccess("themeCustomization");
    if (!access.allowed) {
      return access.response;
    }

    const body = await req.json();
    const {
      activeTheme,
      brandName,
      logoUrl,
      faviconUrl,
      primaryColor,
      accentColor,
      fontFamily,
      bannerHeadline,
      bannerSubheadline,
      bannerImageUrl,
      heroBadge,
      heroCtaText,
      heroCtaLink,
      companyAddress,
      companyCity,
      companyState,
      companyPostalCode,
      companyCountry,
      supportEmail,
      supportPhone,
      taxId,
      announcementBarText,
      showAnnouncementBar,
      socialLinksJson,
      customThemes,
      heroSlides,
      footerText,
    } = body;

    const themeSetting = await prisma.storeThemeSetting.findFirst();

    // Prepare robust socialLinksJson preserving customThemes and heroSlides
    let socialObj: any = {};
    if (typeof socialLinksJson === "string") {
      try {
        socialObj = JSON.parse(socialLinksJson);
      } catch (e) {
        socialObj = {};
      }
    } else if (typeof socialLinksJson === "object" && socialLinksJson !== null) {
      socialObj = { ...socialLinksJson };
    }

    if (Array.isArray(customThemes)) {
      socialObj.customThemes = customThemes;
    } else if (Array.isArray(body?.customThemes)) {
      socialObj.customThemes = body.customThemes;
    } else if (themeSetting?.socialLinksJson && !socialObj.customThemes) {
      try {
        const existing = JSON.parse(themeSetting.socialLinksJson);
        if (Array.isArray(existing?.customThemes)) {
          socialObj.customThemes = existing.customThemes;
        }
      } catch (e) {}
    }

    if (Array.isArray(heroSlides)) {
      socialObj.heroSlides = heroSlides;
    } else if (Array.isArray(body?.heroSlides)) {
      socialObj.heroSlides = body.heroSlides;
    } else if (themeSetting?.socialLinksJson && !socialObj.heroSlides) {
      try {
        const existing = JSON.parse(themeSetting.socialLinksJson);
        if (Array.isArray(existing?.heroSlides)) {
          socialObj.heroSlides = existing.heroSlides;
        }
      } catch (e) {}
    }

    if (Array.isArray(body?.trustBadges)) {
      socialObj.trustBadges = body.trustBadges;
    }
    if (body?.showTrustBadges !== undefined) {
      socialObj.showTrustBadges = body.showTrustBadges;
    }
    if (body?.instagramUrl !== undefined) socialObj.instagramUrl = body.instagramUrl;
    if (body?.instagramHandle !== undefined) socialObj.instagramHandle = body.instagramHandle;
    if (body?.instagramButtonText !== undefined) socialObj.instagramButtonText = body.instagramButtonText;
    if (body?.instagramTitle !== undefined) socialObj.instagramTitle = body.instagramTitle;
    if (body?.instagramSubtitle !== undefined) socialObj.instagramSubtitle = body.instagramSubtitle;
    if (body?.showInstagramSection !== undefined) socialObj.showInstagramSection = body.showInstagramSection;
    if (Array.isArray(body?.instagramPosts)) socialObj.instagramPosts = body.instagramPosts;
    if (body?.showWhatsAppButton !== undefined) socialObj.showWhatsAppButton = body.showWhatsAppButton;
    if (body?.whatsappNumber !== undefined) socialObj.whatsappNumber = body.whatsappNumber;
    if (body?.whatsappMessage !== undefined) socialObj.whatsappMessage = body.whatsappMessage;
    if (body?.whatsappTooltip !== undefined) socialObj.whatsappTooltip = body.whatsappTooltip;
    if (body?.whatsappPosition !== undefined) socialObj.whatsappPosition = body.whatsappPosition;

    // Normalize headerMenu and footerMenu items for universal compatibility (url & href)
    if (Array.isArray(socialObj.headerMenu)) {
      socialObj.headerMenu = socialObj.headerMenu.map((m: any) => ({
        ...m,
        label: m?.label || "",
        url: m?.url || m?.href || "/",
        href: m?.href || m?.url || "/",
      }));
    }
    if (Array.isArray(socialObj.footerMenu)) {
      socialObj.footerMenu = socialObj.footerMenu.map((m: any) => ({
        ...m,
        label: m?.label || "",
        url: m?.url || m?.href || "/",
        href: m?.href || m?.url || "/",
      }));
    }
    if (body?.footerLogoUrl !== undefined) socialObj.footerLogoUrl = body.footerLogoUrl;
    if (socialObj.ctaPrimary && !heroCtaText) {
      // Keep top-level heroCtaText aligned with Theme Editor's ctaPrimary
    }

    const effectiveSupportEmail = socialObj.supportEmail || supportEmail;
    const effectiveSupportPhone = socialObj.whatsappNumber || supportPhone;
    const effectiveHeroCtaText = heroCtaText || socialObj.ctaPrimary;

    const finalSocialLinksJson = JSON.stringify(socialObj);

    const updated = await prisma.storeThemeSetting.upsert({
      where: { id: themeSetting ? themeSetting.id : "cuid_placeholder" },
      update: {
        activeTheme,
        brandName: (brandName !== undefined && brandName.trim().length > 0) ? brandName : themeSetting?.brandName,
        logoUrl,
        faviconUrl,
        primaryColor,
        accentColor,
        fontFamily,
        bannerHeadline,
        bannerSubheadline,
        bannerImageUrl,
        heroBadge: "",
        heroCtaText: effectiveHeroCtaText,
        heroCtaLink,
        companyAddress,
        companyCity,
        companyState,
        companyPostalCode,
        companyCountry,
        supportEmail: effectiveSupportEmail,
        supportPhone: effectiveSupportPhone,
        taxId,
        announcementBarText,
        showAnnouncementBar: Boolean(showAnnouncementBar),
        socialLinksJson: finalSocialLinksJson,
        footerText,
      },
      create: {
        activeTheme: activeTheme || "AVRO_SIGNATURE",
        brandName: brandName || "AVRO Store",
        logoUrl,
        faviconUrl,
        primaryColor: primaryColor || "#0A192F",
        accentColor: accentColor || "#2563EB",
        fontFamily: fontFamily || "Inter, sans-serif",
        bannerHeadline: bannerHeadline || "Find your next",
        bannerSubheadline: bannerSubheadline || "Shop top-rated essentials with fast delivery.",
        bannerImageUrl: bannerImageUrl || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85",
        heroBadge: heroBadge || "EXCLUSIVE COLLECTION",
        heroCtaText: heroCtaText || "Shop Catalog",
        heroCtaLink: heroCtaLink || "/shop",
        companyAddress,
        companyCity,
        companyState,
        companyPostalCode,
        companyCountry: companyCountry || "India",
        supportEmail,
        supportPhone,
        taxId,
        announcementBarText: announcementBarText || "⚡ Free Shipping on orders over ₹999",
        showAnnouncementBar: Boolean(showAnnouncementBar),
        socialLinksJson: finalSocialLinksJson,
        footerText: footerText || "© 2026 AVRO Store. Powered by AVRO.",
      },
    });

    // Two-way sync back to StoreSetting (ads_banners_json HERO_BANNER slides, menus, brand name)
    if (Array.isArray(socialObj.heroSlides)) {
      await syncThemeSlidesToAds(socialObj.heroSlides);
    }
    if (Array.isArray(socialObj.headerMenu)) {
      await prisma.storeSetting
        .upsert({
          where: { key: "store_header_menu" },
          update: { value: JSON.stringify(socialObj.headerMenu) },
          create: { key: "store_header_menu", value: JSON.stringify(socialObj.headerMenu) },
        })
        .catch(() => {});
    }
    if (Array.isArray(socialObj.footerMenu)) {
      await prisma.storeSetting
        .upsert({
          where: { key: "store_footer_menu" },
          update: { value: JSON.stringify(socialObj.footerMenu) },
          create: { key: "store_footer_menu", value: JSON.stringify(socialObj.footerMenu) },
        })
        .catch(() => {});
    }
    if (typeof brandName === "string" && brandName.trim().length > 0) {
      await prisma.storeSetting
        .upsert({
          where: { key: "store_name" },
          update: { value: brandName.trim() },
          create: { key: "store_name", value: brandName.trim() },
        })
        .catch(() => {});
    }

    invalidateStoreThemeCache();
    revalidateStorefrontPages();
    return NextResponse.json({
      success: true,
      message: "Theme customization saved & synced two-way with live storefront!",
      theme: updated,
      customThemes: socialObj.customThemes || [],
      heroSlides: socialObj.heroSlides || [],
    });
  } catch (err: any) {
    console.error("Theme PUT error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
