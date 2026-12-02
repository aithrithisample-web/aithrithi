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

  // Active / Valid License: Normal Storefront
  return (
    <CartProvider>
      <WishlistProvider>
        <div
          className="min-h-screen flex flex-col transition-colors duration-300 pb-24 sm:pb-28 md:pb-0 w-full max-w-full font-sans"
          style={{
            fontFamily: theme?.fontFamily || "'Plus Jakarta Sans', 'Cormorant Garamond', sans-serif",
            ["--color-primary" as any]: theme?.primaryColor || "#58111A",
            ["--color-accent" as any]: theme?.accentColor || "#C5A880",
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
