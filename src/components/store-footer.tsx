"use client";

import Link from "next/link";
import {
  Mail,
  Phone,
  Instagram,
  Youtube,
  MessageCircle,
} from "lucide-react";

interface FooterProps {
  theme?: any;
  customPages?: Array<{ id: string; title: string; slug: string }>;
  categories?: Array<{ id: string; name: string; slug: string }>;
}

export default function StoreFooter({ theme, customPages = [], categories = [] }: FooterProps) {
  const brandName = theme?.brandName || "Aithrithi";
  const currentYear = new Date().getFullYear();

  let customOverrides: any = {};
  try {
    if (theme?.socialLinksJson) {
      customOverrides = JSON.parse(theme.socialLinksJson);
    }
  } catch (e) {
    customOverrides = {};
  }

  const supportEmail = customOverrides.supportEmail || theme?.supportEmail || "info@aithrithi.in";
  const supportPhone = customOverrides.whatsappNumber || theme?.supportPhone || "+91 94965 90984";
  const logoUrl = customOverrides.footerLogoUrl || theme?.logoUrl || "/aithrithi-footer-logo.jpg";
  const footerCardBg = customOverrides?.cardBg || "#FFFFFF";
  const footerTextColor = customOverrides?.textColor || "#222222";
  const footerMutedColor = customOverrides?.textMuted || "#878787";
  const footerAccentColor = theme?.accentColor || "#DEB660";
  const footerFontFamily = theme?.fontFamily || "'Poppins', 'Jost', sans-serif";

  // System standard slugs that have dedicated top-level pages
  const standardSlugs = ["about", "contact", "terms", "privacy-policy", "shipping-policy", "return-policy", "disclaimer"];

  // Dynamic Footer Navigation Links synced with Admin Panel (/admin/content/menus)
  const defaultQuickLinks = [
    { label: "VIP Membership Club", url: "/membership" },
    { label: "About Our Brand", url: "/about" },
    { label: "Contact Us & Atelier", url: "/contact" },
    { label: "Track My Order", url: "/track" },
    { label: "Return & Exchange Request", url: "/return-policy" },
  ];

  const defaultPolicyLinks = [
    { label: "Shipping & Delivery Policy", url: "/shipping-policy" },
    { label: "Return & Replacement Policy", url: "/return-policy" },
    { label: "Terms & Conditions", url: "/terms" },
    { label: "Privacy Policy", url: "/privacy-policy" },
    { label: "Disclaimer", url: "/disclaimer" },
  ];

  const savedFooterMenu: Array<{ label: string; url: string }> =
    Array.isArray(theme?.footerMenu) && theme.footerMenu.length > 0
      ? theme.footerMenu
      : Array.isArray(customOverrides?.footerMenu) && customOverrides.footerMenu.length > 0
      ? customOverrides.footerMenu
      : [];

  const dynamicQuickLinks = savedFooterMenu.length > 0 ? savedFooterMenu.slice(0, Math.ceil(savedFooterMenu.length / 2)) : defaultQuickLinks;
  const dynamicPolicyLinks = savedFooterMenu.length > 0 ? savedFooterMenu.slice(Math.ceil(savedFooterMenu.length / 2)) : defaultPolicyLinks;

  // Filter dynamic custom pages created in Page Editor that aren't standard slugs
  const extraPages = customPages.filter((p) => !standardSlugs.includes(p.slug));

  const defaultCollections = [
    { name: "Wedding Sarees", slug: "sarees" },
    { name: "Designer Kurtis", slug: "kurtis" },
    { name: "Aithrithi Kanjeevaram", slug: "kanjivaram" },
    { name: "Aithrithi Lite", slug: "aithrithi-lite" },
    { name: "Designer Blouses", slug: "blouses" },
  ];

  const displayCollections = categories && categories.length > 0 ? categories : defaultCollections;

  return (
    <footer
      id="nt_footer"
      className="w-full border-t border-[#EBEBEB] font-sans"
      style={{
        backgroundColor: footerCardBg,
        color: footerTextColor,
        fontFamily: footerFontFamily,
      }}
    >
      {/* =====================================================
          FOOTER TOP — 4 Columns
          ===================================================== */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-10 sm:pb-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 text-xs">
          {/* Column 1: Contact Us & Logo */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em] block sm:hidden" style={{ color: footerTextColor }}>
              Contact Us
            </h3>

            <Link href="/" className="inline-block py-1" title={brandName}>
              <img
                src={logoUrl}
                alt={brandName}
                className="h-12 sm:h-14 w-auto max-w-[230px] object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/aithrithi-footer-logo.jpg";
                }}
              />
            </Link>

            <div className="space-y-2 text-[13px] pt-1" style={{ color: footerMutedColor }}>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 shrink-0" style={{ color: footerMutedColor }} />
                <a
                  href={`mailto:${supportEmail}`}
                  className="hover:opacity-80 transition-opacity"
                >
                  {supportEmail}
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 shrink-0" style={{ color: footerMutedColor }} />
                <a
                  href={`tel:${supportPhone.replace(/[^0-9+]/g, "")}`}
                  className="hover:text-[#DEB660] transition-colors"
                >
                  {supportPhone}
                </a>
              </div>
            </div>

            {/* Social Icons — Instagram, YouTube, WhatsApp */}
            <div className="flex items-center gap-2 pt-2">
              <a
                href={customOverrides.instagramUrl || "https://instagram.com/aithrithi.in"}
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full border border-[#D9D9D9] flex items-center justify-center text-[#222222] hover:border-[#DEB660] hover:bg-[#DEB660] hover:text-white transition-all shadow-2xs"
                title="Follow on Instagram"
              >
                <Instagram className="w-3.5 h-3.5" />
              </a>

              <a
                href={customOverrides.youtubeUrl || "https://youtube.com/@aithrithi"}
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full border border-[#D9D9D9] flex items-center justify-center text-[#222222] hover:border-[#FF0000] hover:bg-[#FF0000] hover:text-white transition-all shadow-2xs"
                title="Subscribe on YouTube"
              >
                <Youtube className="w-3.5 h-3.5" />
              </a>

              <a
                href={`https://wa.me/${supportPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent("Hello Aithrithi! I would like to inquire about your collections.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full border border-[#D9D9D9] flex items-center justify-center text-[#222222] hover:border-[#25D366] hover:bg-[#25D366] hover:text-white transition-all shadow-2xs"
                title="Chat on WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Column 2: Collections (Live Synced with DB / Admin Catalog) */}
          <div className="space-y-3 sm:space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em]" style={{ color: footerTextColor }}>
              Collections
            </h3>
            <ul className="space-y-2.5 text-[13px]" style={{ color: footerMutedColor }}>
              {displayCollections.map((col) => (
                <li key={col.slug}>
                  <Link
                    href={`/shop?category=${encodeURIComponent(col.slug)}`}
                    className="hover:opacity-75 transition-opacity"
                  >
                    {col.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/shop" className="hover:opacity-75 transition-opacity font-medium" style={{ color: footerTextColor }}>
                  View All Collections →
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Quick Links & Company */}
          <div className="space-y-3 sm:space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em]" style={{ color: footerTextColor }}>
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-[13px]" style={{ color: footerMutedColor }}>
              {dynamicQuickLinks.map((link: any, idx: number) => (
                <li key={idx}>
                  <Link href={link.url || link.href || "/"} className="hover:text-[#DEB660] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
              {/* Dynamic Pages Created from Admin Page Editor */}
              {extraPages.map((page) => (
                <li key={page.id}>
                  <Link href={`/pages/${page.slug}`} className="hover:text-[#DEB660] transition-colors">
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Customer Care & Policies (Live Synced with Admin Panel) */}
          <div className="space-y-3 sm:space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em]" style={{ color: footerTextColor }}>
              Customer Service
            </h3>
            <ul className="space-y-2.5 text-[13px]" style={{ color: footerMutedColor }}>
              {dynamicPolicyLinks.map((link: any, idx: number) => (
                <li key={idx}>
                  <Link href={link.url || link.href || "/"} className="hover:text-[#DEB660] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* =====================================================
          FOOTER BOTTOM — Theme-Synced Bottom Bar
          ===================================================== */}
      <div
        className="w-full text-[#FFFFFF] py-4 sm:py-5 px-4 text-center"
        style={{ backgroundColor: customOverrides?.footerBg || "#222222" }}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-sans text-center">
          <p className="tracking-wide text-white/90">
            {theme?.footerText?.trim() || `Copyright © ${currentYear} ${brandName}. All rights reserved.`}
          </p>
          <p className="tracking-wide text-white/75 text-[11px]">
            Powered by{" "}
            <a
              href="https://technexttechnologies.in"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: footerAccentColor }}
              className="font-semibold hover:text-white underline-offset-4 hover:underline transition-colors"
            >
              AVRO CART
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
