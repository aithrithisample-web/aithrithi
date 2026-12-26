export const dynamic = "force-dynamic";

import Link from "next/link";
import prisma from "@/lib/prisma";
import {
  ArrowRight,
  ShoppingBag,
  Check,
  Shield,
  Truck,
  RotateCcw,
  Award,
  Heart,
  Star,
  TrendingUp,
  Sparkles,
  Lock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { AVRO_THEMES, AvroThemeDefinition, resolveStoreTheme } from "@/lib/themes-registry";
import { ProductCard } from "@/components/product-card";
import { HomeMembershipSection } from "@/components/home-membership-section";
import { HeroBannerSlider, HeroBannerSlide } from "@/components/hero-banner-slider";
import {
  getCachedCategories,
  getCachedStoreSettingsMap,
  getCachedStoreTheme,
} from "@/lib/theme-cache";
import { getMembershipConfig } from "@/lib/membership";
import { getStorePermissions } from "@/lib/permissions";

const HOMEPAGE_PRODUCT_SELECT = {
  id: true,
  title: true,
  slug: true,
  regularPrice: true,
  salePrice: true,
  stockQuantity: true,
  featured: true,
  createdAt: true,
  images: {
    take: 2,
    orderBy: { sortOrder: "asc" as const },
    select: { url: true, altText: true },
  },
  category: { select: { name: true, slug: true } },
};

function renderTrustIcon(icon: string) {
  switch (icon) {
    case "truck":
      return <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />;
    case "shield":
      return <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />;
    case "award":
      return <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />;
    case "refresh":
      return <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />;
    case "heart":
      return <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />;
    case "sparkles":
      return <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />;
    case "lock":
      return <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />;
    case "check":
    default:
      return <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />;
  }
}

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function StoreHomePage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const themeParam = (
    typeof resolvedParams.theme === "string"
      ? resolvedParams.theme
      : typeof resolvedParams.previewTheme === "string"
      ? resolvedParams.previewTheme
      : undefined
  );

  const [
    dbTheme,
    permissions,
    settingsMap,
    dbCategories,
    dbFeaturedProducts,
    dbProducts,
    membershipConfig,
  ] = await Promise.all([
    getCachedStoreTheme().catch(() => null),
    getStorePermissions().catch(() => null),
    getCachedStoreSettingsMap(["ads_banners_json", "bestseller_product_ids"]).catch(() => ({} as Record<string, string | null>)),
    getCachedCategories().catch(() => []),
    prisma.product
      .findMany({
        where: { status: "PUBLISHED", featured: true },
        select: HOMEPAGE_PRODUCT_SELECT,
        take: 8,
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
    prisma.product
      .findMany({
        where: { status: "PUBLISHED" },
        select: HOMEPAGE_PRODUCT_SELECT,
        take: 12,
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
    getMembershipConfig().catch(() => null),
  ]);

  // Find theme definition matching query param OR db setting (supports both presets and custom merchant themes)
  const activeCode = themeParam || dbTheme?.activeTheme || "AITHRITHI_PRO_COUTURE";
  const themeDef: AvroThemeDefinition = resolveStoreTheme(activeCode, dbTheme);

  // Check if DB customizer has overrides
  let customOverrides: any = {};
  try {
    if (dbTheme?.socialLinksJson) {
      customOverrides = JSON.parse(dbTheme.socialLinksJson);
    }
  } catch (e) {}

  const heroSlides: HeroBannerSlide[] = Array.isArray(customOverrides.heroSlides) ? customOverrides.heroSlides : [];

  // Active Ad Banners from Admin Panel (eynretail-style dynamic ads)
  let activeAds: any[] = [];
  try {
    const adsVal = settingsMap["ads_banners_json"];
    if (adsVal) {
      const parsedAds = JSON.parse(adsVal);
      if (Array.isArray(parsedAds)) {
        activeAds = parsedAds.filter((ad: any) => ad.isActive !== false);
      }
    }
  } catch (e) {}

  // Filter hero-specific ads and mid-page promotional ads
  const heroAds = activeAds.filter((ad: any) => ad.position === "HERO_BANNER" || !ad.position);
  const promoAds = activeAds.filter((ad: any) => ad.position === "PROMO_MIDDLE" || ad.position === "FOOTER_SPOTLIGHT");

  // Map active ads to HeroBannerSlide format
  const mappedAdSlides: HeroBannerSlide[] = (heroAds.length > 0 ? heroAds : activeAds).map((ad: any) => ({
    id: ad.id,
    mediaType: "image",
    mediaUrl: ad.imageUrl,
    mobileImageUrl: ad.mobileImageUrl || customOverrides.heroMobileImageUrl || undefined,
    title: ad.title || "",
    titleImageUrl: ad.titleImageUrl || customOverrides.heroTitleImageUrl || undefined,
    desktopTitleConfig: ad.desktopTitleConfig || customOverrides.heroTitleDesktop || undefined,
    mobileTitleConfig: ad.mobileTitleConfig || customOverrides.heroTitleMobile || undefined,
    titleShadow: ad.titleShadow !== undefined ? ad.titleShadow : customOverrides.heroTitleShadow,
    subtitle: ad.description || "",
    ctaText: "Shop Collection",
    ctaLink: ad.link || "/shop",
    titlePosition: ad.titlePosition || customOverrides.heroTitlePosition,
    showTitle: ad.showTitle !== undefined ? ad.showTitle : (customOverrides.showHeroTitle !== false && customOverrides.heroTitlePosition !== "hidden"),
  }));

  // Dynamic slides prioritize active admin ads, falling back to theme overrides
  const effectiveHeroSlides: HeroBannerSlide[] =
    mappedAdSlides.length > 0
      ? mappedAdSlides
      : heroSlides.length > 0
      ? heroSlides
      : [];

  const primaryColor = !themeParam && dbTheme?.primaryColor ? dbTheme.primaryColor : themeDef.palette.primary;
  const accentColor = !themeParam && dbTheme?.accentColor ? dbTheme.accentColor : themeDef.palette.accent;
  const backgroundColor = !themeParam && customOverrides.backgroundColor ? customOverrides.backgroundColor : themeDef.palette.background;
  const cardBgColor = !themeParam && customOverrides.cardBg ? customOverrides.cardBg : themeDef.palette.cardBg;
  const textColor = !themeParam && customOverrides.textColor ? customOverrides.textColor : themeDef.palette.text;
  const textMutedColor = !themeParam && customOverrides.textMuted ? customOverrides.textMuted : themeDef.palette.textMuted;
  const buttonRadius = !themeParam && customOverrides.buttonRadius ? customOverrides.buttonRadius : themeDef.typography.buttonRadius;
  const badgeRadius = !themeParam && customOverrides.badgeRadius ? customOverrides.badgeRadius : themeDef.typography.badgeRadius;
  const ctaPrimary = !themeParam && (dbTheme?.heroCtaText || customOverrides.ctaPrimary) ? (dbTheme?.heroCtaText || customOverrides.ctaPrimary) : themeDef.hero.ctaPrimary;
  const ctaPrimaryLink = !themeParam && dbTheme?.heroCtaLink ? dbTheme.heroCtaLink : "/shop";
  const showTrustBadges = !themeParam && customOverrides.showTrustBadges !== undefined ? customOverrides.showTrustBadges : true;
  const trustBadges = !themeParam && Array.isArray(customOverrides.trustBadges) ? customOverrides.trustBadges : themeDef.trustBadges;

  // Dynamic Homepage Sections, Editorial & Callout Banners synced two-way with Theme Editor
  const homepageSections = (!themeParam && customOverrides.homepageSections) || {};
  const showQuickChips = homepageSections.showQuickChips !== false;
  const showCategoriesSection = homepageSections.showCategoriesSection !== false;
  const categoriesTitle = homepageSections.categoriesTitle || "Product Categories";
  const categoriesSubtitle =
    homepageSections.categoriesSubtitle ||
    "Explore handcrafted silhouettes curated for everyday grace and grand celebrations.";
  const showPromoAds = homepageSections.showPromoAds !== false;
  const showFeaturedSection = homepageSections.showFeaturedSection !== false;
  const featuredTitle = homepageSections.featuredTitle || "New Arrivals";
  const featuredSubtitle =
    homepageSections.featuredSubtitle ||
    "Handpicked designer creations fresh from Kerala's master looms.";
  const featuredCtaText = homepageSections.featuredCtaText || "View More";
  const showBestSellersSection = homepageSections.showBestSellersSection !== false;
  const bestSellersTitle = homepageSections.bestSellersTitle || "Best Sellers";
  const bestSellersSubtitle =
    homepageSections.bestSellersSubtitle ||
    "Our most coveted handcrafted drapes and signature couture ensembles.";
  const showMembershipSection = homepageSections.showMembershipSection !== false;
  const membershipTitle = homepageSections.membershipTitle || membershipConfig?.programName;
  const membershipSubtitle = homepageSections.membershipSubtitle || membershipConfig?.tagline;

  const editorialBanner = (!themeParam && customOverrides.editorialBanner) || {};
  const showEditorialBanner = editorialBanner.show !== false;
  const editorialImage =
    editorialBanner.imageUrl ||
    "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2400&q=95";
  const editorialBadge = editorialBanner.badge || "Aithrithi Lite · Couture Atelier";
  const editorialTitle = editorialBanner.title || "Style Within Reach";
  const editorialSubtitle =
    editorialBanner.subtitle ||
    "Lightweight artisanal sarees, festive designer kurtas, and breezy everyday luxury handcrafted for modern royalty.";
  const editorialCtaText = editorialBanner.ctaText || "Shop Collection";
  const editorialCtaLink = editorialBanner.ctaLink || "/shop";

  const calloutBanner = (!themeParam && customOverrides.calloutBanner) || {};
  const showCalloutBanner = calloutBanner.show !== false;
  const calloutBadge = calloutBanner.badge || "Devika's Atelier · Handcrafted Elegance";
  const calloutTitle = calloutBanner.title || "Woven with Devotion, Styled for Royalty";
  const calloutSubtitle =
    calloutBanner.subtitle ||
    "Experience the timeless allure of authentic artisanal sarees and handcrafted designer kurtis delivered directly to your doorstep with luxury concierge unboxing.";
  const calloutPrimaryText = calloutBanner.ctaPrimaryText || "Explore Sarees & Kurtis";
  const calloutPrimaryLink = calloutBanner.ctaPrimaryLink || "/shop";
  const calloutSecondaryText = calloutBanner.ctaSecondaryText || "Track My Order";
  const calloutSecondaryLink = calloutBanner.ctaSecondaryLink || "/track";

  const showInstagramSection = !themeParam && customOverrides.showInstagramSection !== false;
  const instagramPosts = !themeParam && Array.isArray(customOverrides.instagramPosts) ? customOverrides.instagramPosts : [];
  const instagramTitle = (!themeParam && customOverrides.instagramTitle) || "Atelier on Instagram";
  const instagramSubtitle =
    (!themeParam && customOverrides.instagramSubtitle) ||
    "Tag #AithrithiDevika to be featured in our royal couture gallery";
  const instagramUrl = (!themeParam && customOverrides.instagramUrl) || "https://instagram.com/aithrithi.in";
  const instagramButtonText =
    (!themeParam && customOverrides.instagramButtonText) ||
    `Follow ${(!themeParam && customOverrides.instagramHandle) || "@aithrithi.in"} on Instagram`;

  const headline = dbTheme?.bannerHeadline && !themeParam ? dbTheme.bannerHeadline : themeDef.hero.headline;
  const subheadline = dbTheme?.bannerSubheadline && !themeParam ? dbTheme.bannerSubheadline : themeDef.hero.subheadline;
  const heroImage = dbTheme?.bannerImageUrl && !themeParam ? dbTheme.bannerImageUrl : themeDef.hero.imageUrl;

  const allowReviews = permissions ? permissions.check("productReviews").allowed : false;

  // Curated Featured Products: Prioritize marked featured products, else recent products
  const featuredProductsToDisplay =
    dbFeaturedProducts.length > 0
      ? dbFeaturedProducts
      : dbProducts.slice(0, 4);

  // Fetch Best Seller product IDs configured in Admin Panel
  let bestSellerIds: string[] = [];
  try {
    const bsVal = settingsMap["bestseller_product_ids"];
    if (bsVal) {
      const parsed = JSON.parse(bsVal);
      if (Array.isArray(parsed)) bestSellerIds = parsed;
    }
  } catch (e) {}

  // Products designated as Best Sellers from Admin Panel
  let bestSellerProducts = dbProducts.filter((p) => bestSellerIds.includes(p.id));

  // If no products explicitly marked as Best Sellers in admin yet, fallback to top products
  if (bestSellerProducts.length === 0) {
    bestSellerProducts = dbProducts.slice(0, 8);
  }

  // Live Catalog products: Remaining products not already shown in Featured showcase
  const catalogProducts =
    dbFeaturedProducts.length > 0
      ? dbProducts.filter((p) => !dbFeaturedProducts.some((fp) => fp.id === p.id))
      : dbProducts.slice(4);

  // Top-level main categories (subcategories remain accessible in nav dropdowns and shop filters)
  const topLevelDbCategories = dbCategories.filter((c) => !c.parentId);
  const homepageCategories = topLevelDbCategories.length > 0 ? topLevelDbCategories : dbCategories;

  // Categories for showcase: Live DB categories from Admin Panel or theme defaults
  const categoriesToDisplay =
    homepageCategories.length > 0
      ? homepageCategories.map((c) => ({
          slug: c.slug,
          name: c.name,
          imageUrl:
            c.image ||
            "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80",
          itemCount: `${c._count?.products || 0} Products`,
        }))
      : themeDef.sampleCategories;

  // Hero Quick Chips: Live DB top-level categories if available, else curated keywords
  const heroQuickChips =
    homepageCategories.length > 0
      ? homepageCategories.slice(0, 6).map((c) => ({
          label: c.name,
          href: `/shop?category=${encodeURIComponent(c.slug)}`,
        }))
      : [
          { label: "Handloom Sarees", href: "/shop?q=Saree" },
          { label: "Designer Kurtis", href: "/shop?q=Kurti" },
          { label: "Pure Tussar Silks", href: "/shop?q=Silk" },
          { label: "Festive Royale", href: "/shop?q=Festive" },
          { label: "New Arrivals", href: "/shop?q=New" },
        ];

  const isDarkHero =
    themeDef.hero.style === "tech-contrast" ||
    themeDef.hero.style === "luxury-dark" ||
    themeDef.hero.style === "industrial-bold";

  const btnBorderRadius =
    buttonRadius === "rounded-full" ? "9999px"
    : buttonRadius === "rounded-none" ? "0px"
    : buttonRadius === "rounded-2xl" ? "16px"
    : "12px";

  const badgeBorderRadius =
    badgeRadius === "rounded-full" ? "9999px"
    : badgeRadius === "rounded-none" ? "0px"
    : "8px";

  const cardBorderRadius =
    themeDef.typography.buttonRadius === "rounded-none" ? "0px"
    : "16px";

  return (
    <div
      className="pb-24 transition-colors duration-300"
      style={{ backgroundColor: backgroundColor, color: textColor }}
    >
      {/* =====================================================
          1. HERO SECTION — Full Widescreen Boutique Slider (Vedhika Style)
          ===================================================== */}
      <section
        className="relative w-full overflow-hidden border-b border-black/5 transition-colors duration-300"
        style={{ backgroundColor: backgroundColor }}
      >
        {/* Full-bleed Background Hero Slider without bulky frames or borders */}
        <HeroBannerSlider
          slides={effectiveHeroSlides}
          fallbackImage={activeAds[0]?.imageUrl || heroImage || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=2400&q=95"}
          fallbackMobileImage={customOverrides.heroMobileImageUrl || undefined}
          fallbackTitle={headline}
          fallbackTitleImageUrl={customOverrides.heroTitleImageUrl || undefined}
          fallbackDesktopTitleConfig={customOverrides.heroTitleDesktop || undefined}
          fallbackMobileTitleConfig={customOverrides.heroTitleMobile || undefined}
          fallbackTitleShadow={customOverrides.heroTitleShadow !== false}
          fallbackTagline={subheadline}
          fallbackCtaText={ctaPrimary}
          fallbackCtaLink={ctaPrimaryLink}
          themeDef={themeDef}
          isDarkHero={isDarkHero}
          primaryColor={primaryColor}
          accentColor={accentColor}
          buttonRadius={buttonRadius}
          titlePosition={customOverrides.heroTitlePosition || "center"}
          showTitle={customOverrides.showHeroTitle !== false && customOverrides.heroTitlePosition !== "hidden"}
        />

        {/* Quick Category Chips — Clean Navigation Strip + VIP Membership Button */}
        {showQuickChips && heroQuickChips.length > 0 && (
          <div className="w-full border-t border-[#F0F0F0] bg-white" style={{ backgroundColor: cardBgColor }}>
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-5">
              <div className="flex items-center sm:justify-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar py-1 px-0.5 touch-pan-x">
                {heroQuickChips.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    style={{ borderRadius: btnBorderRadius, color: textColor, backgroundColor: cardBgColor }}
                    className="px-4 py-2 sm:px-6 sm:py-2.5 text-[11px] sm:text-xs font-sans font-medium tracking-[0.14em] uppercase border border-[#E5E5E5] shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md flex-shrink-0 whitespace-nowrap active:scale-95 hover:border-[#DEB660] hover:bg-[#DEB660] hover:text-black"
                  >
                    {item.label}
                  </Link>
                ))}
                {membershipConfig?.enabled && showMembershipSection && (
                  <Link
                    href="#membership"
                    style={{
                      borderRadius: btnBorderRadius,
                      backgroundColor: primaryColor,
                      borderColor: accentColor,
                      color: "#FFFFFF",
                    }}
                    className="px-4 py-2 sm:px-6 sm:py-2.5 text-[11px] sm:text-xs font-sans font-bold tracking-[0.14em] uppercase border shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md flex-shrink-0 whitespace-nowrap active:scale-95"
                  >
                    ★ VIP Membership
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* =====================================================
          2. BRAND HERITAGE & PROMISE STRIP — Ultra-Minimal & Refined
          ===================================================== */}
      {showTrustBadges && trustBadges.length > 0 && (
        <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-4 sm:mt-6">
          <div
            className={`border-y py-3 sm:py-4.5 grid grid-cols-2 ${
              trustBadges.length === 1
                ? "grid-cols-1"
                : trustBadges.length === 2
                ? "grid-cols-2 lg:grid-cols-2"
                : trustBadges.length === 3
                ? "grid-cols-2 lg:grid-cols-3"
                : "grid-cols-2 lg:grid-cols-4"
            } gap-3.5 sm:gap-6`}
            style={{ borderColor: "rgba(88, 17, 26, 0.12)" }}
          >
            {trustBadges.map((badge: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center gap-2.5 sm:gap-3 group min-w-0"
              >
                <div
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-colors"
                  style={{
                    backgroundColor: "rgba(88, 17, 26, 0.05)",
                    color: primaryColor,
                  }}
                >
                  {renderTrustIcon(badge.icon)}
                </div>
                <div className="min-w-0 flex-1">
                  <strong
                    className="block text-[11px] sm:text-xs font-serif font-bold tracking-wider uppercase truncate"
                    style={{ color: textColor }}
                  >
                    {badge.title}
                  </strong>
                  <span
                    className="text-[10px] sm:text-[10.5px] line-clamp-1 block leading-tight text-stone-500 font-sans mt-0.5"
                  >
                    {badge.subtitle}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================
          3. CATEGORY SHOWCASE — Vedhika Product Categories (Centered Fashion Cards)
          ===================================================== */}
      {showCategoriesSection && (
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8 mt-12 sm:mt-16">
        <div className="text-center space-y-1.5 max-w-2xl mx-auto">
          <h2 className="text-xl sm:text-2xl lg:text-[24px] font-sans font-medium uppercase tracking-[0.1em]" style={{ color: textColor }}>
            {categoriesTitle}
          </h2>
          <p className="text-xs sm:text-[13px] font-sans tracking-wide" style={{ color: textMutedColor }}>
            {categoriesSubtitle}
          </p>
        </div>

        {/* Categories Showcase: Strictly single row, centered on desktop, fluid horizontal snap carousel on mobile */}
        <div className="flex overflow-x-auto sm:overflow-x-auto lg:overflow-x-visible no-scrollbar gap-3 sm:gap-4 md:gap-5 lg:gap-6 pb-2 px-1 snap-x touch-pan-x justify-start sm:justify-center items-start pt-2 flex-nowrap">
          {categoriesToDisplay.map((category) => (
            <Link
              key={category.slug}
              href={`/shop?category=${encodeURIComponent(category.slug)}`}
              className="group flex flex-col items-center flex-1 min-w-[135px] sm:min-w-[155px] md:min-w-[175px] max-w-[230px] flex-shrink-0 sm:flex-shrink snap-center transition-transform duration-300 hover:-translate-y-1"
            >
              <div
                className="w-full aspect-[4/5] border border-[#E7E7E7] rounded-none p-1.5 sm:p-2 shadow-2xs group-hover:border-[#DEB660] group-hover:shadow-md transition-all duration-300 flex items-center justify-center overflow-hidden"
                style={{ backgroundColor: cardBgColor }}
              >
                <img
                  src={category.imageUrl}
                  alt={category.name}
                  decoding="async"
                  className="w-full h-full object-cover rounded-none transform-gpu group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </div>
              <span
                className="mt-3.5 text-sm sm:text-[15px] md:text-[16px] font-sans font-semibold uppercase tracking-[0.12em] group-hover:text-[#DEB660] transition-colors text-center w-full px-1 line-clamp-1"
                style={{ color: textColor }}
              >
                {category.name}
              </span>
            </Link>
          ))}
        </div>
      </section>
      )}

      {/* =====================================================
          3.5 DYNAMIC PROMOTIONAL ADS — Professional & Minimal (Poppins Font)
          ===================================================== */}
      {showPromoAds && promoAds.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {promoAds.map((ad: any) => {
              const hasBannerTitle = Boolean(ad.title && String(ad.title).replace(/[\s.,\-_]+/g, "").length > 0);
              const hasBannerDescription = Boolean(
                ad.description && String(ad.description).replace(/[\s.,\-_]+/g, "").length > 0
              );

              return (
                <Link
                  key={ad.id}
                  href={ad.link || "/shop"}
                  className="group relative overflow-hidden rounded-none min-h-[220px] sm:min-h-[280px] flex items-end p-6 sm:p-8 border border-[#E7E7E7] shadow-2xs transition-all duration-300 hover:shadow-md"
                >
                  <img
                    src={ad.imageUrl}
                    alt={hasBannerTitle ? ad.title : "Promotional Banner"}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transform-gpu transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 transition-colors duration-300 ${
                      hasBannerTitle || hasBannerDescription
                        ? "bg-black/40 group-hover:bg-black/50"
                        : "bg-black/10 group-hover:bg-black/25"
                    }`}
                  />

                  <div className="relative z-10 space-y-2 text-white max-w-md">
                    {hasBannerTitle && (
                      <h3 className="text-xl sm:text-2xl font-sans font-normal tracking-wide text-white line-clamp-1">
                        {ad.title}
                      </h3>
                    )}
                    {hasBannerDescription && (
                      <p className="text-xs text-white/80 line-clamp-2 leading-relaxed font-sans font-light">
                        {ad.description}
                      </p>
                    )}
                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium uppercase tracking-[0.16em] text-white border-b border-white/60 group-hover:border-white pb-0.5 transition-colors">
                        <span>Explore Collection</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================
          4. FEATURED PRODUCTS (New Arrivals — Vedhika Style)
          ===================================================== */}
      {showFeaturedSection && (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 mt-12 sm:mt-16">
        <div className="text-center space-y-1">
          <h2 className="text-2xl sm:text-3xl font-sans font-medium tracking-tight" style={{ color: textColor }}>
            {featuredTitle}
          </h2>
          <p className="text-xs font-sans tracking-wide" style={{ color: textMutedColor }}>
            {featuredSubtitle}
          </p>
        </div>

        {/* Product Carousel / Grid — Exactly 2 items side-by-side on mobile, 4 on desktop */}
        <div className="relative group/carousel">
          <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
            {featuredProductsToDisplay.length > 0 ? (
              featuredProductsToDisplay.map((p: any) => (
                <div key={p.id} className="w-[calc(50vw-22px)] sm:w-auto shrink-0 snap-start">
                  <ProductCard product={p} showReviews={false} />
                </div>
              ))
            ) : (
              themeDef.sampleProducts.map((p) => {
                const hasDiscount = p.compareAtPrice && p.compareAtPrice > p.price;
                return (
                  <div
                    key={p.slug}
                    className="w-[calc(50vw-22px)] sm:w-auto shrink-0 snap-start group rounded-none bg-white transition-all duration-300 flex flex-col justify-start relative"
                  >
                    <div className="relative aspect-[2/3] overflow-hidden bg-slate-100">
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="pt-2 sm:pt-3 space-y-1 flex-grow flex flex-col justify-start text-left">
                      <h3 className="font-sans font-medium text-[12px] sm:text-[14px] uppercase tracking-[0.08em] line-clamp-3 sm:line-clamp-4 leading-[1.5] text-[#191919]">
                        {p.title}
                      </h3>
                      <div className="pt-0.5 flex items-baseline gap-2">
                        <span className="text-xs sm:text-[14px] font-medium text-[#191919] font-sans">
                          Rs. {p.price.toLocaleString("en-IN")}.00
                        </span>
                        {hasDiscount && (
                          <span className="text-[11px] sm:text-[12px] text-[#878787] line-through font-sans">
                            Rs. {p.compareAtPrice!.toLocaleString("en-IN")}.00
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Centered Sharp Rectangular View More Button (Theme-Synced Curvature) */}
        <div className="text-center pt-4 sm:pt-6">
          <Link
            href="/shop"
            style={{ borderRadius: btnBorderRadius, color: textColor, borderColor: textColor, backgroundColor: cardBgColor }}
            className="inline-block px-12 py-3.5 border-2 hover:bg-[#DEB660] hover:border-[#DEB660] hover:text-white font-sans font-bold text-xs uppercase tracking-[0.16em] transition-all duration-300 active:scale-95 shadow-xs"
          >
            {featuredCtaText}
          </Link>
        </div>
      </section>
      )}

      {/* =====================================================
          MID-PAGE EDITORIAL BANNER — Synced with Admin Theme Editor
          ===================================================== */}
      {showEditorialBanner && (
      <section className="avro-section-defer w-full relative overflow-hidden min-h-[360px] sm:min-h-[440px] flex items-center justify-center my-12 sm:my-20">
        <img
          src={editorialImage}
          alt={editorialTitle}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/25 pointer-events-none" />

        <div className="relative z-10 max-w-2xl mx-auto px-4 text-center text-white space-y-3 sm:space-y-4">
          <span className="text-[11px] sm:text-xs font-sans font-medium uppercase tracking-[0.24em] block" style={{ color: accentColor }}>
            {editorialBadge}
          </span>
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-sans font-light tracking-wide text-white leading-tight">
            {editorialTitle}
          </h2>
          <p className="text-xs sm:text-sm text-white/85 max-w-lg mx-auto font-sans font-light leading-relaxed tracking-wide">
            {editorialSubtitle}
          </p>
          <div className="pt-2">
            <Link
              href={editorialCtaLink}
              style={{ borderRadius: btnBorderRadius }}
              className="inline-block px-10 py-3.5 border border-white bg-transparent hover:bg-white text-white hover:text-[#191919] font-sans font-medium text-xs uppercase tracking-[0.18em] transition-all duration-300 shadow-xs"
            >
              {editorialCtaText}
            </Link>
          </div>
        </div>
      </section>
      )}

      {/* =====================================================
          5. BEST SELLER PRODUCTS (Clean Minimal Header — Synced with Theme Editor)
          ===================================================== */}
      {showBestSellersSection && bestSellerProducts.length > 0 && (
        <section className="avro-section-defer max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-[#E7E7E7]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-sans font-medium tracking-tight" style={{ color: textColor }}>
                {bestSellersTitle}
              </h2>
              <p className="text-xs font-sans tracking-wide mt-1" style={{ color: textMutedColor }}>
                {bestSellersSubtitle}
              </p>
            </div>
            <Link
              href="/shop?sort=bestselling"
              style={{ color: textColor }}
              className="text-xs font-sans font-bold tracking-[0.14em] uppercase hover:text-[#DEB660] transition-colors flex items-center gap-1"
            >
              <span>View All ({bestSellerProducts.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {bestSellerProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  ...p,
                  isBestSeller: true,
                }}
                showReviews={allowReviews}
              />
            ))}
          </div>
        </section>
      )}

      {/* =====================================================
          5.3 VIP MEMBERSHIP BUYING SECTION (Product-Style Cards)
          ===================================================== */}
      {showMembershipSection && membershipConfig?.enabled && (
        <HomeMembershipSection
          config={membershipConfig}
          sectionTitle={membershipTitle}
          sectionSubtitle={membershipSubtitle}
          cardBgColor={cardBgColor}
          textColor={textColor}
          textMutedColor={textMutedColor}
          primaryColor={primaryColor}
          accentColor={accentColor}
          btnBorderRadius={btnBorderRadius}
        />
      )}

      {/* =====================================================
          5.5 CURATED INSTAGRAM LOOKBOOK — Synced with Theme Editor
          ===================================================== */}
      {showInstagramSection && instagramPosts.length > 0 && (
        <section className="avro-section-defer max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-[#E7E7E7]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-sans font-medium tracking-tight" style={{ color: textColor }}>
                {instagramTitle}
              </h2>
              <p className="text-xs font-sans tracking-wide mt-1" style={{ color: textMutedColor }}>
                {instagramSubtitle}
              </p>
            </div>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ borderRadius: btnBorderRadius }}
              className="px-5 py-2.5 border border-[#222222] text-xs font-sans font-bold uppercase tracking-[0.14em] hover:bg-[#DEB660] hover:border-[#DEB660] hover:text-black transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>{instagramButtonText}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
            {instagramPosts.slice(0, 8).map((post: any, idx: number) => (
              <a
                key={post.id || idx}
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-[4/5] bg-stone-100 overflow-hidden border border-[#E7E7E7]"
              >
                <img
                  src={post.imageUrl}
                  alt={post.caption || post.category || "Instagram Look"}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-white">
                  {post.category && (
                    <span className="text-[10px] uppercase tracking-widest font-bold text-[#DEB660]">
                      {post.category}
                    </span>
                  )}
                  {post.caption && (
                    <p className="text-[11px] line-clamp-2 text-white/90 mt-0.5">{post.caption}</p>
                  )}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================
          6. CALLOUT BANNER — Full-width CTA strip Synced with Theme Editor
          ===================================================== */}
      {showCalloutBanner && (
      <section className="avro-section-defer max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16 mb-12">
        <div
          className="p-6 sm:p-12 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl border border-[#DEB660]/40"
          style={{
            borderRadius: btnBorderRadius,
            backgroundColor:
              calloutBanner.bgColor ||
              (!themeParam && customOverrides.footerBg) ||
              (themeDef.palette.footerBg && themeDef.palette.footerBg !== "#F5F5F7" && themeDef.palette.footerBg !== "#FFFFFF"
                ? themeDef.palette.footerBg
                : "#222222"),
          }}
        >
          <div className="max-w-xl space-y-3 relative z-10 text-left">
            <span className="text-[10px] font-sans font-bold tracking-[0.18em] uppercase px-3 py-1 bg-[#DEB660]/20 border border-[#DEB660]/50 inline-block" style={{ borderRadius: badgeBorderRadius, color: accentColor }}>
              {calloutBadge}
            </span>

            <h2 className="text-2xl sm:text-3xl font-sans font-medium tracking-tight text-white leading-snug drop-shadow-sm">
              {calloutTitle}
            </h2>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans font-normal opacity-95">
              {calloutSubtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 relative z-10 flex-shrink-0 w-full sm:w-auto">
            <Link
              href={calloutPrimaryLink}
              style={{ borderRadius: btnBorderRadius }}
              className="inline-flex items-center justify-center px-8 py-3.5 bg-white text-[#222222] hover:bg-[#DEB660] hover:text-black font-sans font-bold text-xs uppercase tracking-[0.16em] transition-all shadow-md"
            >
              {calloutPrimaryText}
            </Link>
            <Link
              href={calloutSecondaryLink}
              style={{ borderRadius: btnBorderRadius }}
              className="inline-flex items-center justify-center px-7 py-3.5 border-2 border-white/80 bg-transparent text-white hover:bg-white hover:text-black font-sans font-bold text-xs uppercase tracking-[0.16em] transition-all shadow-xs"
            >
              {calloutSecondaryText}
            </Link>
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
