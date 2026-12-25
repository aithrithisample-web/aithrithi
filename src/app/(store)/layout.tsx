export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { CartProvider } from "@/context/cart-context";
import { WishlistProvider } from "@/context/wishlist-context";
import { StoreNav } from "@/components/store-nav";
import StoreFooter from "@/components/store-footer";
import { ThemePreviewDock } from "@/components/theme-preview-dock";
import { WhatsAppFloatingWidget } from "@/components/whatsapp-floating-widget";
import { getStoreLicenseStatus } from "@/lib/license-client";
import {
  getCachedCategories,
  getCachedFooterPages,
  getCachedStoreTheme,
} from "@/lib/theme-cache";
import { StoreMaintenanceScreen } from "@/components/store-maintenance-screen";
import { resolveStoreTheme } from "@/lib/themes-registry";

export async function generateMetadata(): Promise<Metadata> {
  const theme = await getCachedStoreTheme().catch(() => null);
  const customIcon = theme?.faviconUrl || "/favicon.svg";
  return {
    icons: {
      icon: [
        { url: customIcon },
        { url: "/favicon.png", type: "image/png" },
      ],
      shortcut: "/favicon.png",
      apple: "/apple-touch-icon.png",
    },
  };
}

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let theme: any = null;
  let customPages: any[] = [];
  let allCategories: any[] = [];
  let footerCategories: any[] = [];
  let licenseStatus: any = null;

  try {
    const [t, p, c, lic] = await Promise.all([
      getCachedStoreTheme().catch(() => null),
      getCachedFooterPages().catch(() => []),
      getCachedCategories().catch(() => []),
      getStoreLicenseStatus().catch(() => null),
    ]);
    theme = t;
    customPages = p;
    allCategories = c;
    footerCategories = c.filter((cat: any) => !cat.parentId).slice(0, 6);
    licenseStatus = lic;
  } catch (e) {
    // Database unseeded or unreachable
  }

  if (!licenseStatus) {
    licenseStatus = {
      valid: true,
      status: "ACTIVE",
      plan: "ENTERPRISE",
      entitlements: {} as any,
      domain: "localhost",
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      isGracePeriod: false,
    };
  }

  let customSocial: any = {};
  try {
    if (theme?.socialLinksJson) customSocial = JSON.parse(theme.socialLinksJson);
  } catch (e) {}

  // Check 1: Storefront explicitly disabled from Admin Panel
  const isStorefrontDisabledByAdmin =
    customSocial.storefrontDisabled === true ||
    customSocial.isStorefrontActive === false ||
    customSocial.maintenanceMode === true;

  // Check 2: License inactive, expired, suspended, revoked, or non-active status
  const now = Date.now();
  const isPastExpiry = licenseStatus.expiresAt ? new Date(licenseStatus.expiresAt).getTime() <= now : false;
  const isLicenseNotActive =
    !licenseStatus.valid ||
    (licenseStatus.status !== "ACTIVE" && licenseStatus.status !== "TRIAL") ||
    isPastExpiry;

  // If website is not active or disabled from admin, show luxury Maintenance Screen with AVRO logo
  const isUnderMaintenance = isStorefrontDisabledByAdmin || isLicenseNotActive;

  if (isUnderMaintenance) {
    const brandName = theme?.brandName || "Aithrithi";
    const whatsappNumber = customSocial.whatsappNumber || theme?.supportPhone;
    const maintenanceHeadline = customSocial.maintenanceHeadline;
    const maintenanceMessage = customSocial.maintenanceMessage;

    return (
      <StoreMaintenanceScreen
        brandName={brandName}
        supportPhone={theme?.supportPhone}
        supportEmail={theme?.supportEmail}
        whatsappNumber={whatsappNumber}
        maintenanceHeadline={maintenanceHeadline}
        maintenanceMessage={maintenanceMessage}
        disabledByAdmin={isStorefrontDisabledByAdmin}
        licenseStatus={licenseStatus}
      />
    );
  }

  const resolvedThemeDef = resolveStoreTheme(theme?.activeTheme || "AITHRITHI_PRO_COUTURE", theme);
  const storePrimary = theme?.primaryColor || resolvedThemeDef.palette.primary || "#58111A";
  const storeAccent = theme?.accentColor || resolvedThemeDef.palette.accent || "#DEB660";
  const storeBg = customSocial.backgroundColor || resolvedThemeDef.palette.background || "#FAF7F5";
  const storeCardBg = customSocial.cardBg || resolvedThemeDef.palette.cardBg || "#FFFFFF";
  const storeText = customSocial.textColor || resolvedThemeDef.palette.text || "#222222";
  const storeTextMuted = customSocial.textMuted || resolvedThemeDef.palette.textMuted || "#878787";
  const storeHeaderBg = customSocial.headerBg || resolvedThemeDef.palette.headerBg || "#FFFFFF";
  const storeFooterBg = customSocial.footerBg || resolvedThemeDef.palette.footerBg || "#222222";
  const storeFontFamily = theme?.fontFamily || resolvedThemeDef.typography.fontFamily || "'Poppins', 'Jost', sans-serif";
  const storeButtonRadius =
    (customSocial.buttonRadius || resolvedThemeDef.typography.buttonRadius) === "rounded-full"
      ? "9999px"
      : (customSocial.buttonRadius || resolvedThemeDef.typography.buttonRadius) === "rounded-none"
      ? "0px"
      : "12px";

  // Active / Valid License: Normal Storefront
  return (
    <CartProvider>
      <WishlistProvider>
        <div
          id="store-theme-root"
          className="min-h-screen flex flex-col transition-colors duration-300 pb-24 sm:pb-28 md:pb-0 w-full max-w-full font-sans"
          style={{
            backgroundColor: storeBg,
            color: storeText,
            fontFamily: storeFontFamily,
            ["--store-font-family" as any]: storeFontFamily,
            ["--store-primary" as any]: storePrimary,
            ["--store-accent" as any]: storeAccent,
            ["--store-bg" as any]: storeBg,
            ["--store-card-bg" as any]: storeCardBg,
            ["--store-text" as any]: storeText,
            ["--store-text-muted" as any]: storeTextMuted,
            ["--store-header-bg" as any]: storeHeaderBg,
            ["--store-footer-bg" as any]: storeFooterBg,
            ["--store-btn-radius" as any]: storeButtonRadius,
            ["--color-primary" as any]: storePrimary,
            ["--color-accent" as any]: storeAccent,
          }}
        >
          <StoreNav theme={theme} categories={allCategories} />
          <main className="flex-grow w-full max-w-full overflow-x-hidden">{children}</main>
          <StoreFooter theme={theme} customPages={customPages} categories={footerCategories} />
          <WhatsAppFloatingWidget theme={theme} />
          <ThemePreviewDock initialThemeCode={theme?.activeTheme} />
        </div>
      </WishlistProvider>
    </CartProvider>
  );
}
