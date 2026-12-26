"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Palette,
  Eye,
  CheckCircle2,
  Save,
  Check,
  Zap,
  Sliders,
  ChevronRight,
  Monitor,
  Tablet,
  Smartphone,
  RotateCcw,
  ExternalLink,
  Layers,
  Type,
  Image as ImageIcon,
  Shield,
  Truck,
  Award,
  Heart,
  ShoppingBag,
  ArrowRight,
  Info,
  Upload,
  Loader2,
  Lock,
  Sparkles,
  Plus,
  Trash2,
  Copy,
  Pencil,
  X,
  Video,
  Film,
  Tag,
  Play,
  ArrowUp,
  ArrowDown,
  Instagram,
  MessageCircle,
  Search,
  Crop,
} from "lucide-react";
const ImageCropResizeModal = dynamic(
  () => import("@/components/admin/image-crop-resize-modal"),
  { ssr: false }
);
const UpgradePlanModal = dynamic(
  () => import("@/components/admin/UpgradePlanModal").then((m) => m.UpgradePlanModal),
  { ssr: false }
);
import { AVRO_THEMES, AvroThemeDefinition, resolveStoreTheme, getAllThemes } from "@/lib/themes-registry";
import { LockedFeatureBanner } from "@/components/admin/LockedFeatureBanner";
import { PlanTier } from "@/lib/license-core";
import { HeroPngTitleEditor } from "@/components/admin/hero-png-title-editor";
import {
  bgFocusToCssPosition,
  DEFAULT_DESKTOP_HERO_TITLE_CONFIG,
  DEFAULT_MOBILE_HERO_TITLE_CONFIG,
  getHeroTitlePreviewStyle,
  normalizeHeroViewportConfig,
} from "@/lib/hero-title";

const BASIC_ALLOWED_THEMES = ["VEDHIKA_BOUTIQUE", "AITHRITHI_MAROON", "COUTURE_NOVA_LOFT", "AVRO_SIGNATURE", "FASHION_NOIR", "TALIM_DEFAULT"];

export default function ThemesAdminPage() {
  const [permissions, setPermissions] = useState<{
    plan: PlanTier;
    featureMatrix: Record<string, { allowed: boolean }>;
  } | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [themeConfig, setThemeConfig] = useState<any>(null);
  const [customOverrides, setCustomOverrides] = useState<any>({
    backgroundColor: "#F8FAFC",
    cardBg: "#FFFFFF",
    textColor: "#0F172A",
    textMuted: "#64748B",
    buttonRadius: "rounded-xl",
    badgeRadius: "rounded-full",
    ctaPrimary: "SHOP NOW",
    heroMobileImageUrl: "",
    announcementBg: "#0A192F",
    announcementTextColor: "#FFFFFF",
    trustBadges: [
      { title: "Express Dispatch", subtitle: "Shipped within 24 hours", icon: "truck" },
      { title: "Safe & Encrypted Checkout", subtitle: "256-bit SSL encrypted payments", icon: "shield" },
      { title: "Verified Authentic", subtitle: "100% Genuine manufacturer guarantee", icon: "award" },
      { title: "7-Day Easy Replacement", subtitle: "Zero hassle doorstep resolution", icon: "refresh" },
    ],
  });

  const [activeTab, setActiveTab] = useState<"EDITOR" | "CUSTOM" | "LIBRARY">("EDITOR");
  const [editorSection, setEditorSection] = useState<"COLORS" | "TYPOGRAPHY" | "HERO" | "SECTIONS" | "ANNOUNCEMENT" | "TRUST" | "FOOTER" | "SOCIAL">("COLORS");
  const [liveCatalog, setLiveCatalog] = useState<{
    categories: any[];
    products: any[];
    promoAds: any[];
    headerMenu: any[];
    footerMenu: any[];
  }>({ categories: [], products: [], promoAds: [], headerMenu: [], footerMenu: [] });
  const [uploadingEditorialImg, setUploadingEditorialImg] = useState(false);
  const [uploadingIgIndex, setUploadingIgIndex] = useState<number | null>(null);
  const [viewportMode, setViewportMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [isUploadingMobileHero, setIsUploadingMobileHero] = useState(false);
  const [isUploadingBrandLogo, setIsUploadingBrandLogo] = useState(false);
  const [isUploadingFooterLogo, setIsUploadingFooterLogo] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [activatingCode, setActivatingCode] = useState<string | null>(null);
  const [uploadingThemeSlideIndex, setUploadingThemeSlideIndex] = useState<number | null>(null);
  const [uploadingSlideMobileIndex, setUploadingSlideMobileIndex] = useState<number | null>(null);
  const [uploadingSlidePngIndex, setUploadingSlidePngIndex] = useState<number | null>(null);

  // Image Studio Cropper & Resizer States
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropperTargetUrl, setCropperTargetUrl] = useState<string>("");
  const [editingSlideIndex, setEditingSlideIndex] = useState<number | null>(null);
  const [editingCropField, setEditingCropField] = useState<"desktop" | "mobile">("desktop");

  const handleCropperSave = (processedUrl: string) => {
    if (editingSlideIndex !== null && editingSlideIndex >= 0) {
      handleUpdateThemeSlide(
        editingSlideIndex,
        editingCropField === "mobile" ? "mobileImageUrl" : "mediaUrl",
        processedUrl
      );
    } else if (editingCropField === "mobile") {
      setCustomOverrides((prev: any) => {
        const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
        if (slides.length === 1) {
          slides[0] = { ...slides[0], mobileImageUrl: processedUrl };
        }
        return {
          ...prev,
          heroMobileImageUrl: processedUrl,
          ...(slides.length === 1 ? { heroSlides: slides } : {}),
        };
      });
    } else {
      setThemeConfig({ ...themeConfig, bannerImageUrl: processedUrl });
      setCustomOverrides((prev: any) => {
        const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
        if (slides.length === 1) {
          slides[0] = { ...slides[0], mediaUrl: processedUrl };
          return { ...prev, heroSlides: slides };
        }
        return prev;
      });
    }
  };

  // Custom Theme Management & Builder States
  const [customThemes, setCustomThemes] = useState<AvroThemeDefinition[]>([]);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingThemeId, setEditingThemeId] = useState<string | null>(null);

  const [ctName, setCtName] = useState("");
  const [ctIndustry, setCtIndustry] = useState("Fashion & Apparel");
  const [ctTagline, setCtTagline] = useState("");
  const [ctBasePreset, setCtBasePreset] = useState("AVRO_SIGNATURE");
  const [ctPrimary, setCtPrimary] = useState("#0A192F");
  const [ctAccent, setCtAccent] = useState("#2563EB");
  const [ctBackground, setCtBackground] = useState("#FAFAFA");
  const [ctCardBg, setCtCardBg] = useState("#FFFFFF");
  const [ctText, setCtText] = useState("#0F172A");
  const [ctTextMuted, setCtTextMuted] = useState("#64748B");
  const [ctBorder, setCtBorder] = useState("#E2E8F0");
  const [ctHeaderBg, setCtHeaderBg] = useState("#FFFFFF");
  const [ctFooterBg, setCtFooterBg] = useState("#0A192F");
  const [ctFontFamily, setCtFontFamily] = useState("Inter, -apple-system, sans-serif");
  const [ctHeadingClass, setCtHeadingClass] = useState("font-sans tracking-tight font-extrabold");
  const [ctButtonRadius, setCtButtonRadius] = useState("rounded-xl");
  const [ctBadgeRadius, setCtBadgeRadius] = useState("rounded-full");
  const [ctHeroHeadline, setCtHeroHeadline] = useState("");
  const [ctHeroHighlight, setCtHeroHighlight] = useState("");
  const [ctHeroSubheadline, setCtHeroSubheadline] = useState("");
  const [ctHeroBadge, setCtHeroBadge] = useState("");
  const [ctHeroCtaPrimary, setCtHeroCtaPrimary] = useState("Shop Collection");
  const [ctHeroImageUrl, setCtHeroImageUrl] = useState("https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85");
  const [ctAnnouncementText, setCtAnnouncementText] = useState("Free express delivery on all orders over ₹999 with 7-day easy returns");
  const [ctAnnouncementBg, setCtAnnouncementBg] = useState("#0A192F");
  const [ctAnnouncementTextColor, setCtAnnouncementTextColor] = useState("#FFFFFF");
  const [ctShowAnnouncement, setCtShowAnnouncement] = useState(true);

  const categories = [
    { key: "ALL", label: "All Presets" },
    { key: "Luxury Couture & Artisanal Living", label: "Haute Couture" },
    { key: "Fashion & Apparel", label: "Fashion" },
    { key: "Consumer Electronics & Gadgets", label: "Electronics" },
    { key: "Grocery & Daily Fresh", label: "Grocery" },
    { key: "Cosmetics & Skincare", label: "Cosmetics" },
    { key: "Fine Jewelry & Heirlooms", label: "Jewelry" },
    { key: "Fitness & Athletic Performance", label: "Fitness" },
    { key: "Home Decor & Furnishings", label: "Home" },
    { key: "Baby, Kids & Nursery", label: "Kids" },
    { key: "Artisan Crafts & Handmade Ceramics", label: "Crafts" },
    { key: "Outdoor, Hiking & Travel Gear", label: "Travel & Outdoor" },
    { key: "Pet Supplies, Food & Accessories", label: "Pets" },
    { key: "Mobiles, Cases & Tech Accessories", label: "Mobiles" },
  ];

  const fontOptions = [
    { label: "Vedhika Signature (Poppins & Jost)", value: "'Poppins', 'Jost', sans-serif" },
    { label: "Aithrithi Minimal Luxury (Cormorant Garamond & Jakarta Sans)", value: "'Plus Jakarta Sans', 'Cormorant Garamond', sans-serif" },
    { label: "Cormorant & Jakarta (Aithrithi Luxury Editorial)", value: "'Cormorant Garamond', 'Plus Jakarta Sans', serif" },
    { label: "Inter (Modern Minimal)", value: "Inter, -apple-system, sans-serif" },
    { label: "Plus Jakarta Sans (Crisp Tech)", value: "'Plus Jakarta Sans', sans-serif" },
    { label: "Outfit (Geometric Clean)", value: "Outfit, sans-serif" },
    { label: "Playfair Display (Luxury Serif)", value: "'Playfair Display', serif" },
    { label: "Syne (Editorial Streetwear)", value: "Syne, sans-serif" },
    { label: "Space Grotesk (Tech High-End)", value: "'Space Grotesk', monospace" },
  ];

  const heroImagePresets = [
    { label: "Aithrithi Festive Maroon", url: "https://aydgnokektxslpaukbou.supabase.co/storage/v1/object/public/store-assets/aithrithi-hero.jpg" },
    { label: "Saree Couture (Editorial)", url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=2400&q=95" },
    { label: "Festive Designer Kurti", url: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=2400&q=95" },
    { label: "Aithrithi Lite Atelier", url: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=2400&q=95" },
    { label: "Handloom Silk Lookbook", url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2400&q=95" },
  ];

  const loadTheme = () => {
    setLoading(true);
    fetch("/api/admin/permissions")
      .then((res) => res.json())
      .then((perm) => {
        if (perm && perm.plan) setPermissions(perm);
      })
      .catch(() => {});

    fetch("/api/admin/themes")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.theme) {
          setThemeConfig(data.theme);
          if (data.liveCatalog) {
            setLiveCatalog(data.liveCatalog);
          }
          let loadedCustom: AvroThemeDefinition[] = [];
          if (Array.isArray(data.customThemes)) {
            loadedCustom = data.customThemes;
          }
          if (data.theme.socialLinksJson) {
            try {
              const parsed = JSON.parse(data.theme.socialLinksJson);
              if (Array.isArray(parsed?.customThemes) && parsed.customThemes.length > 0) {
                loadedCustom = parsed.customThemes;
              }
              const syncedHeader =
                Array.isArray(parsed?.headerMenu) && parsed.headerMenu.length > 0
                  ? parsed.headerMenu
                  : Array.isArray(data.liveCatalog?.headerMenu)
                  ? data.liveCatalog.headerMenu
                  : [];
              const syncedFooter =
                Array.isArray(parsed?.footerMenu) && parsed.footerMenu.length > 0
                  ? parsed.footerMenu
                  : Array.isArray(data.liveCatalog?.footerMenu)
                  ? data.liveCatalog.footerMenu
                  : [];
              setCustomOverrides((prev: any) => ({
                ...prev,
                ...parsed,
                ...(syncedHeader.length > 0 ? { headerMenu: syncedHeader } : {}),
                ...(syncedFooter.length > 0 ? { footerMenu: syncedFooter } : {}),
              }));
            } catch (e) {
              // ignore
            }
          }
          setCustomThemes(loadedCustom);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTheme();
  }, []);

  const handleApplyPreset = async (preset: AvroThemeDefinition) => {
    if (permissions?.plan === "BASIC" && !BASIC_ALLOWED_THEMES.includes(preset.code)) {
      setUpgradeModalOpen(true);
      return;
    }

    setActivatingCode(preset.code);
    const newOverrides = {
      ...customOverrides,
      backgroundColor: preset.palette.background,
      cardBg: preset.palette.cardBg,
      textColor: preset.palette.text,
      textMuted: preset.palette.textMuted,
      headerBg: preset.palette.headerBg || "#FFFFFF",
      footerBg: preset.palette.footerBg || "#222222",
      buttonRadius: preset.typography.buttonRadius,
      badgeRadius: preset.typography.badgeRadius,
      heroBadge: preset.hero.badge,
      headlineHighlight: preset.hero.headlineHighlight || "",
      ctaPrimary: preset.hero.ctaPrimary,
      ctaSecondary: preset.hero.ctaSecondary,
      announcementBg: preset.announcementBar.bg,
      announcementTextColor: preset.announcementBar.textColor,
      trustBadges: preset.trustBadges,
      customThemes,
    };

    const newConfig = {
      ...themeConfig,
      activeTheme: preset.code,
      brandName: themeConfig?.brandName || preset.name,
      primaryColor: preset.palette.primary,
      accentColor: preset.palette.accent,
      fontFamily: preset.typography.fontFamily,
      bannerHeadline: themeConfig?.bannerHeadline || preset.hero.headline,
      bannerSubheadline: themeConfig?.bannerSubheadline || preset.hero.subheadline,
      bannerImageUrl: themeConfig?.bannerImageUrl || preset.hero.imageUrl,
      announcementBarText: preset.announcementBar.text,
      showAnnouncementBar: themeConfig?.showAnnouncementBar ?? false,
      socialLinksJson: JSON.stringify(newOverrides),
      customThemes,
    };

    setThemeConfig(newConfig);
    setCustomOverrides(newOverrides);

    try {
      const res = await fetch("/api/admin/themes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newConfig),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3500);
      }
    } finally {
      setActivatingCode(null);
    }
  };

  const handleSaveTheme = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (permissions?.featureMatrix?.themeCustomization?.allowed === false) {
      setUpgradeModalOpen(true);
      return;
    }

    setIsSaving(true);
    setSaveSuccess(false);

    const payload = {
      ...themeConfig,
      customThemes,
      socialLinksJson: JSON.stringify({
        ...customOverrides,
        customThemes,
      }),
    };

    try {
      const res = await fetch("/api/admin/themes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      } else if (res.status === 403) {
        setUpgradeModalOpen(true);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddThemeSlide = () => {
    const existing = Array.isArray(customOverrides.heroSlides) ? customOverrides.heroSlides : [];
    const newSlide = {
      id: `slide-${Date.now()}`,
      mediaType: "image",
      mediaUrl: themeConfig?.bannerImageUrl || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=2400&q=95",
      mobileImageUrl: "",
      titleImageUrl: "",
      title: "",
      subtitle: "",
      ctaText: customOverrides.ctaPrimary || "SHOP NOW",
      ctaLink: "/shop",
    };
    setCustomOverrides({ ...customOverrides, heroSlides: [...existing, newSlide] });
  };

  const handleUpdateThemeSlide = (index: number, field: string, value: any) => {
    const existing = Array.isArray(customOverrides.heroSlides) ? [...customOverrides.heroSlides] : [];
    existing[index] = { ...existing[index], [field]: value };
    setCustomOverrides({ ...customOverrides, heroSlides: existing });
  };

  const handleDeleteThemeSlide = (index: number) => {
    const existing = Array.isArray(customOverrides.heroSlides) ? customOverrides.heroSlides : [];
    setCustomOverrides({ ...customOverrides, heroSlides: existing.filter((_: any, i: number) => i !== index) });
  };

  const handleThemeSlideFileUpload = async (file: File, index: number) => {
    if (!file) return;
    setUploadingThemeSlideIndex(index);
    try {
      const data = new FormData();
      data.append("file", file);
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: data,
      });
      const result = await res.json();
      if (result.success && result.url) {
        const isVideo =
          file.type.startsWith("video/") ||
          [".mp4", ".webm", ".mov", ".ogg", ".m4v"].some((ext) =>
            file.name.toLowerCase().endsWith(ext)
          );
        const existing = Array.isArray(customOverrides.heroSlides) ? [...customOverrides.heroSlides] : [];
        existing[index] = {
          ...existing[index],
          mediaUrl: result.url,
          mediaType: isVideo ? "video" : "image",
        };
        setCustomOverrides({ ...customOverrides, heroSlides: existing });
      } else {
        alert(result.error || "File upload failed.");
      }
    } catch (e: any) {
      alert("Upload failed: " + e.message);
    } finally {
      setUploadingThemeSlideIndex(null);
    }
  };

  // ----------------------------------------------------
  // TRUST BADGES ENGINE (ADD / REMOVE / REORDER)
  // ----------------------------------------------------

  const handleAddTrustBadge = () => {
    const existing = Array.isArray(customOverrides.trustBadges) ? customOverrides.trustBadges : [];
    const newBadge = {
      title: "Handcrafted Luxury",
      subtitle: "Pure handloom & artisanal quality",
      icon: "award",
    };
    setCustomOverrides({
      ...customOverrides,
      trustBadges: [...existing, newBadge],
      showTrustBadges: true,
    });
  };

  const handleUpdateTrustBadge = (index: number, field: string, value: any) => {
    const existing = Array.isArray(customOverrides.trustBadges) ? [...customOverrides.trustBadges] : [];
    if (!existing[index]) return;
    existing[index] = { ...existing[index], [field]: value };
    setCustomOverrides({ ...customOverrides, trustBadges: existing });
  };

  const handleDeleteTrustBadge = (index: number) => {
    const existing = Array.isArray(customOverrides.trustBadges) ? customOverrides.trustBadges : [];
    setCustomOverrides({
      ...customOverrides,
      trustBadges: existing.filter((_: any, i: number) => i !== index),
    });
  };

  const handleMoveTrustBadge = (index: number, direction: "up" | "down") => {
    const existing = Array.isArray(customOverrides.trustBadges) ? [...customOverrides.trustBadges] : [];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= existing.length) return;
    const temp = existing[index];
    existing[index] = existing[targetIdx];
    existing[targetIdx] = temp;
    setCustomOverrides({ ...customOverrides, trustBadges: existing });
  };

  const handleResetAithrithiBadges = () => {
    const defaultAithrithiBadges = [
      {
        title: "Artisanal Heritage",
        subtitle: "Handcrafted by generational master artisans",
        icon: "award",
      },
      {
        title: "Pure Handloom Luxury",
        subtitle: "Ethically spun mulmul, tussar silks & organic dyes",
        icon: "heart",
      },
      {
        title: "Complimentary Express Delivery",
        subtitle: "Fast doorstep delivery with luxury gift unboxing",
        icon: "truck",
      },
      {
        title: "Effortless 7-Day Exchange",
        subtitle: "Doorstep pickup supported by our style concierge",
        icon: "refresh",
      },
    ];
    setCustomOverrides({
      ...customOverrides,
      trustBadges: defaultAithrithiBadges,
      showTrustBadges: true,
    });
  };

  // ----------------------------------------------------
  // INSTAGRAM & WHATSAPP SOCIAL ENGINE
  // ----------------------------------------------------

  const handleAddInstagramPost = () => {
    const existing = Array.isArray(customOverrides.instagramPosts) ? customOverrides.instagramPosts : [];
    const newPost = {
      id: `ig-${Date.now()}`,
      imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80",
      caption: "New Atelier Look · Handcrafted luxury handloom saree by Devika.",
      likes: "2.5k",
      postUrl: customOverrides.instagramUrl || "https://instagram.com/aithrithi.in",
      category: "Handloom Saree",
      isVideo: false,
    };
    setCustomOverrides({ ...customOverrides, instagramPosts: [...existing, newPost] });
  };

  const handleUpdateInstagramPost = (index: number, field: string, value: any) => {
    const existing = Array.isArray(customOverrides.instagramPosts) ? [...customOverrides.instagramPosts] : [];
    if (existing[index]) {
      existing[index] = { ...existing[index], [field]: value };
      setCustomOverrides({ ...customOverrides, instagramPosts: existing });
    }
  };

  const handleDeleteInstagramPost = (index: number) => {
    const existing = Array.isArray(customOverrides.instagramPosts) ? [...customOverrides.instagramPosts] : [];
    existing.splice(index, 1);
    setCustomOverrides({ ...customOverrides, instagramPosts: existing });
  };

  const handleMoveInstagramPost = (index: number, direction: "up" | "down") => {
    const existing = Array.isArray(customOverrides.instagramPosts) ? [...customOverrides.instagramPosts] : [];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= existing.length) return;
    const temp = existing[index];
    existing[index] = existing[targetIndex];
    existing[targetIndex] = temp;
    setCustomOverrides({ ...customOverrides, instagramPosts: existing });
  };

  const handleUploadIgImage = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingIgIndex(index);
    const data = new FormData();
    data.append("file", file);

    try {
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: data,
      });
      const result = await res.json();
      if (res.ok && result.url) {
        handleUpdateInstagramPost(index, "imageUrl", result.url);
      } else {
        alert(result.error || "File upload failed.");
      }
    } catch (err: any) {
      alert("Upload failed: " + err.message);
    } finally {
      setUploadingIgIndex(null);
    }
  };

  // ----------------------------------------------------
  // CUSTOM THEMES ENGINE (GROW & PLUS UNLOCKED)
  // ----------------------------------------------------

  const handleOpenCreateNewTheme = (basePresetCode?: string) => {
    if (permissions?.plan === "BASIC") {
      setUpgradeModalOpen(true);
      return;
    }

    const base =
      AVRO_THEMES.find((t) => t.code === basePresetCode || t.id === basePresetCode) ||
      AVRO_THEMES[12]; // Default AVRO Signature

    setEditingThemeId(null);
    setCtName("");
    setCtIndustry(base.industry || "Fashion & Apparel");
    setCtTagline("");
    setCtBasePreset(base.code);
    setCtPrimary(base.palette.primary);
    setCtAccent(base.palette.accent);
    setCtBackground(base.palette.background);
    setCtCardBg(base.palette.cardBg);
    setCtText(base.palette.text);
    setCtTextMuted(base.palette.textMuted);
    setCtBorder(base.palette.border);
    setCtHeaderBg(base.palette.headerBg || "#FFFFFF");
    setCtFooterBg(base.palette.footerBg || "#0A192F");
    setCtFontFamily(base.typography.fontFamily);
    setCtHeadingClass(base.typography.headingClass);
    setCtButtonRadius(base.typography.buttonRadius);
    setCtBadgeRadius(base.typography.badgeRadius);
    setCtHeroHeadline(base.hero.headline);
    setCtHeroHighlight(base.hero.headlineHighlight || "");
    setCtHeroSubheadline(base.hero.subheadline);
    setCtHeroBadge(base.hero.badge);
    setCtHeroCtaPrimary(base.hero.ctaPrimary);
    setCtHeroImageUrl(base.hero.imageUrl);
    setCtAnnouncementText(base.announcementBar.text);
    setCtAnnouncementBg(base.announcementBar.bg);
    setCtAnnouncementTextColor(base.announcementBar.textColor);
    setCtShowAnnouncement(true);
    setCustomModalOpen(true);
  };

  const handleEditCustomTheme = (theme: AvroThemeDefinition) => {
    setEditingThemeId(theme.id);
    setCtName(theme.name);
    setCtIndustry(theme.industry);
    setCtTagline(theme.tagline);
    setCtBasePreset(theme.code);
    setCtPrimary(theme.palette.primary);
    setCtAccent(theme.palette.accent);
    setCtBackground(theme.palette.background);
    setCtCardBg(theme.palette.cardBg);
    setCtText(theme.palette.text);
    setCtTextMuted(theme.palette.textMuted);
    setCtBorder(theme.palette.border);
    setCtHeaderBg(theme.palette.headerBg || "#FFFFFF");
    setCtFooterBg(theme.palette.footerBg || "#0A192F");
    setCtFontFamily(theme.typography.fontFamily);
    setCtHeadingClass(theme.typography.headingClass);
    setCtButtonRadius(theme.typography.buttonRadius);
    setCtBadgeRadius(theme.typography.badgeRadius);
    setCtHeroHeadline(theme.hero.headline);
    setCtHeroHighlight(theme.hero.headlineHighlight || "");
    setCtHeroSubheadline(theme.hero.subheadline);
    setCtHeroBadge(theme.hero.badge);
    setCtHeroCtaPrimary(theme.hero.ctaPrimary);
    setCtHeroImageUrl(theme.hero.imageUrl);
    setCtAnnouncementText(theme.announcementBar.text);
    setCtAnnouncementBg(theme.announcementBar.bg);
    setCtAnnouncementTextColor(theme.announcementBar.textColor);
    setCtShowAnnouncement(true);
    setCustomModalOpen(true);
  };

  const handleSaveCustomTheme = async (activateNow: boolean = false) => {
    if (permissions?.plan === "BASIC") {
      setCustomModalOpen(false);
      setUpgradeModalOpen(true);
      return;
    }

    if (!ctName.trim()) {
      alert("Please enter a name for your custom theme.");
      return;
    }

    setIsSaving(true);

    const baseTheme = AVRO_THEMES.find((t) => t.code === ctBasePreset) || AVRO_THEMES[12];
    const timestamp = Date.now();
    const themeId = editingThemeId || `custom-${timestamp}`;
    const themeCode = editingThemeId
      ? (customThemes.find((t) => t.id === editingThemeId)?.code || `CUSTOM_${timestamp}`)
      : `CUSTOM_${timestamp}`;

    const newThemeDef: AvroThemeDefinition = {
      id: themeId,
      code: themeCode,
      name: ctName.trim(),
      industry: ctIndustry,
      referenceUrl: "#",
      referenceDisplay: "Custom Merchant Theme",
      tagline: ctTagline.trim() || `Exclusive custom theme for ${ctName}`,
      description: `Custom branded theme with bespoke ${ctIndustry.toLowerCase()} visual styling, typography, and layout rules.`,
      isIncludedInFree: false,
      palette: {
        primary: ctPrimary,
        accent: ctAccent,
        background: ctBackground,
        cardBg: ctCardBg,
        text: ctText,
        textMuted: ctTextMuted,
        border: ctBorder,
        badgeBg: ctPrimary,
        badgeText: "#FFFFFF",
        headerBg: ctHeaderBg,
        footerBg: ctFooterBg,
        accentGlow: "rgba(37,99,235,0.08)",
      },
      typography: {
        fontFamily: ctFontFamily,
        headingClass: ctHeadingClass,
        bodyClass: "font-sans",
        buttonRadius: ctButtonRadius,
        badgeRadius: ctBadgeRadius,
      },
      hero: {
        badge: ctHeroBadge || "EXCLUSIVE COLLECTION",
        headline: ctHeroHeadline || ctName,
        headlineHighlight: ctHeroHighlight || "",
        subheadline: ctHeroSubheadline || "Discover handcrafted products and curated essentials.",
        ctaPrimary: ctHeroCtaPrimary || "Shop Collection",
        ctaSecondary: "Explore Catalog",
        imageUrl: ctHeroImageUrl,
        style: "editorial-split",
      },
      announcementBar: {
        text: ctAnnouncementText,
        bg: ctAnnouncementBg,
        textColor: ctAnnouncementTextColor,
      },
      trustBadges: baseTheme.trustBadges || [
        { title: "Express Dispatch", subtitle: "Shipped within 24 hours", icon: "truck" },
        { title: "Safe & Encrypted Checkout", subtitle: "256-bit SSL encrypted payments", icon: "shield" },
        { title: "Verified Authentic", subtitle: "100% Genuine manufacturer guarantee", icon: "award" },
        { title: "7-Day Easy Replacement", subtitle: "Zero hassle doorstep resolution", icon: "refresh" },
      ],
      sampleCategories: baseTheme.sampleCategories || [],
      sampleProducts: baseTheme.sampleProducts || [],
    };

    let updatedList: AvroThemeDefinition[];
    if (editingThemeId) {
      updatedList = customThemes.map((t) => (t.id === editingThemeId ? newThemeDef : t));
    } else {
      updatedList = [newThemeDef, ...customThemes];
    }

    setCustomThemes(updatedList);

    // Prepare payload
    let payloadConfig = { ...themeConfig };
    let newOverrides = { ...customOverrides, customThemes: updatedList };

    if (activateNow) {
      newOverrides = {
        ...newOverrides,
        backgroundColor: newThemeDef.palette.background,
        cardBg: newThemeDef.palette.cardBg,
        textColor: newThemeDef.palette.text,
        textMuted: newThemeDef.palette.textMuted,
        buttonRadius: newThemeDef.typography.buttonRadius,
        badgeRadius: newThemeDef.typography.badgeRadius,
        heroBadge: newThemeDef.hero.badge,
        headlineHighlight: newThemeDef.hero.headlineHighlight || "",
        ctaPrimary: newThemeDef.hero.ctaPrimary,
        ctaSecondary: newThemeDef.hero.ctaSecondary,
        announcementBg: newThemeDef.announcementBar.bg,
        announcementTextColor: newThemeDef.announcementBar.textColor,
        trustBadges: newThemeDef.trustBadges,
      };

      payloadConfig = {
        ...payloadConfig,
        activeTheme: newThemeDef.code,
        brandName: `${newThemeDef.name} Store`,
        primaryColor: newThemeDef.palette.primary,
        accentColor: newThemeDef.palette.accent,
        fontFamily: newThemeDef.typography.fontFamily,
        bannerHeadline: newThemeDef.hero.headline,
        bannerSubheadline: newThemeDef.hero.subheadline,
        bannerImageUrl: newThemeDef.hero.imageUrl,
        announcementBarText: newThemeDef.announcementBar.text,
        showAnnouncementBar: ctShowAnnouncement,
      };

      setThemeConfig(payloadConfig);
      setCustomOverrides(newOverrides);
    }

    payloadConfig.socialLinksJson = JSON.stringify(newOverrides);
    payloadConfig.customThemes = updatedList;

    try {
      const res = await fetch("/api/admin/themes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadConfig),
      });

      if (res.ok) {
        setCustomModalOpen(false);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      } else if (res.status === 403) {
        setCustomModalOpen(false);
        setUpgradeModalOpen(true);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleActivateCustomTheme = async (theme: AvroThemeDefinition) => {
    if (permissions?.plan === "BASIC") {
      setUpgradeModalOpen(true);
      return;
    }

    setActivatingCode(theme.code);
    const newOverrides = {
      ...customOverrides,
      backgroundColor: theme.palette.background,
      cardBg: theme.palette.cardBg,
      textColor: theme.palette.text,
      textMuted: theme.palette.textMuted,
      buttonRadius: theme.typography.buttonRadius,
      badgeRadius: theme.typography.badgeRadius,
      heroBadge: theme.hero.badge,
      headlineHighlight: theme.hero.headlineHighlight || "",
      ctaPrimary: theme.hero.ctaPrimary,
      ctaSecondary: theme.hero.ctaSecondary,
      announcementBg: theme.announcementBar.bg,
      announcementTextColor: theme.announcementBar.textColor,
      trustBadges: theme.trustBadges,
      customThemes,
    };

    const newConfig = {
      ...themeConfig,
      activeTheme: theme.code,
      brandName: `${theme.name} Store`,
      primaryColor: theme.palette.primary,
      accentColor: theme.palette.accent,
      fontFamily: theme.typography.fontFamily,
      bannerHeadline: theme.hero.headline,
      bannerSubheadline: theme.hero.subheadline,
      bannerImageUrl: theme.hero.imageUrl,
      announcementBarText: theme.announcementBar.text,
      showAnnouncementBar: true,
      socialLinksJson: JSON.stringify(newOverrides),
      customThemes,
    };

    setThemeConfig(newConfig);
    setCustomOverrides(newOverrides);

    try {
      const res = await fetch("/api/admin/themes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newConfig),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3500);
      }
    } finally {
      setActivatingCode(null);
    }
  };

  const handleDuplicateCustomTheme = async (theme: AvroThemeDefinition) => {
    if (permissions?.plan === "BASIC") {
      setUpgradeModalOpen(true);
      return;
    }

    const timestamp = Date.now();
    const clonedTheme: AvroThemeDefinition = {
      ...theme,
      id: `custom-${timestamp}`,
      code: `CUSTOM_${timestamp}`,
      name: `${theme.name} (Copy)`,
    };

    const updated = [clonedTheme, ...customThemes];
    setCustomThemes(updated);

    const newOverrides = { ...customOverrides, customThemes: updated };
    await fetch("/api/admin/themes", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...themeConfig,
        customThemes: updated,
        socialLinksJson: JSON.stringify(newOverrides),
      }),
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleDeleteCustomTheme = async (themeId: string) => {
    const target = customThemes.find((t) => t.id === themeId);
    if (!target) return;
    if (!confirm(`Are you sure you want to delete the custom theme "${target.name}"?`)) return;

    const updated = customThemes.filter((t) => t.id !== themeId);
    setCustomThemes(updated);

    const isCurrentActive =
      themeConfig?.activeTheme === target.code || themeConfig?.activeTheme === target.id;

    const newOverrides = { ...customOverrides, customThemes: updated };
    const payload: any = {
      ...themeConfig,
      customThemes: updated,
      socialLinksJson: JSON.stringify(newOverrides),
    };

    if (isCurrentActive) {
      payload.activeTheme = "AVRO_SIGNATURE";
      setThemeConfig((prev: any) => ({ ...prev, activeTheme: "AVRO_SIGNATURE" }));
    }

    await fetch("/api/admin/themes", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const filteredThemes =
    selectedFilter === "ALL"
      ? AVRO_THEMES
      : AVRO_THEMES.filter((t) => t.industry === selectedFilter);

  if (loading) {
    return <div className="text-xs text-slate-500 py-16 text-center">Loading AVRO Visual Theme Engine...</div>;
  }

  const allThemesList = [...customThemes, ...AVRO_THEMES];
  const activeThemeObj =
    allThemesList.find(
      (t) =>
        t.code === themeConfig?.activeTheme ||
        t.id === themeConfig?.activeTheme ||
        (themeConfig?.activeTheme === "TALIM_DEFAULT" && t.code === "AVRO_SIGNATURE")
    ) ||
    allThemesList.find((t) => t.code === "VEDHIKA_BOUTIQUE") ||
    AVRO_THEMES[0];

  const previewWidthClass =
    viewportMode === "mobile"
      ? "max-w-[390px]"
      : viewportMode === "tablet"
      ? "max-w-[768px]"
      : "w-full";

  return (
    <div className="space-y-6">
      {/* Top Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
              AVRO THEME STUDIO 2026
            </span>
            <span className="text-xs text-slate-400">· Active Preset: {activeThemeObj.name}</span>
          </div>
          <h1 className="text-2xl font-black text-[#0A192F] mt-1">Store Theme & Visual Editor</h1>
          <p className="text-xs text-slate-500">
            Customize typography, branding palette, announcements, hero banner, and trust badges with live preview.
          </p>
        </div>

        {/* Action Buttons & Tabs */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Main Navigation Tabs */}
          <div className="flex overflow-x-auto p-1 bg-slate-200/80 rounded-xl text-xs font-bold scrollbar-none max-w-full">
            <button
              onClick={() => setActiveTab("EDITOR")}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === "EDITOR"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-[#2563EB]" />
              Visual Theme Editor
            </button>
            <button
              onClick={() => {
                if (permissions?.plan === "BASIC") {
                  setUpgradeModalOpen(true);
                } else {
                  setActiveTab("CUSTOM");
                }
              }}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === "CUSTOM"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Custom Themes</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-700">
                {customThemes.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab("LIBRARY")}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === "LIBRARY"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              13 Preset Archetypes
            </button>
          </div>

          <button
            type="button"
            onClick={loadTheme}
            disabled={loading}
            title="Sync latest live website banners, menus & catalog into editor"
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
          >
            <svg className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
            </svg>
            <span>Sync Live</span>
          </button>

          <a
            href="/"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Storefront</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>

          <button
            onClick={() => handleSaveTheme()}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl bg-[#0A192F] hover:bg-[#1E293B] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isSaving ? "Publishing..." : "Save & Publish"}</span>
          </button>
        </div>
      </div>

      {/* Save Success Banner */}
      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Theme customizations published! Your live storefront reflects all changes instantly.</span>
          </div>
          <a
            href="/"
            target="_blank"
            className="text-xs text-emerald-800 underline hover:text-emerald-950 flex items-center gap-1"
          >
            Inspect Storefront <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {/* Locked Feature Notice if on Basic Plan */}
      {permissions && permissions.featureMatrix.themeCustomization?.allowed === false && (
        <LockedFeatureBanner
          feature="themeCustomization"
          currentPlan={permissions.plan}
          onUpgradeSuccess={loadTheme}
        />
      )}

      {/* TAB 1: VISUAL THEME EDITOR (SPLIT PANE) */}
      {activeTab === "EDITOR" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANE: CUSTOMIZER CONTROLS (5 COLS) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col">
            {/* Editor Sub-Tabs Navigation */}
            <div className="flex items-center border-b border-slate-200 bg-slate-50/70 p-1.5 overflow-x-auto text-[11px] font-bold gap-1 scrollbar-none">
              <button
                onClick={() => setEditorSection("COLORS")}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  editorSection === "COLORS"
                    ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Colors & Palette
              </button>
              <button
                onClick={() => setEditorSection("TYPOGRAPHY")}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  editorSection === "TYPOGRAPHY"
                    ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Typography & Shapes
              </button>
              <button
                onClick={() => setEditorSection("HERO")}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  editorSection === "HERO"
                    ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Hero Banner
              </button>
              <button
                onClick={() => setEditorSection("ANNOUNCEMENT")}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  editorSection === "ANNOUNCEMENT"
                    ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Announcement
              </button>
              <button
                onClick={() => setEditorSection("TRUST")}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  editorSection === "TRUST"
                    ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Trust Badges
              </button>
              <button
                onClick={() => setEditorSection("FOOTER")}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  editorSection === "FOOTER"
                    ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Branding
              </button>
              <button
                onClick={() => setEditorSection("SECTIONS")}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  editorSection === "SECTIONS"
                    ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Sections & Menus
              </button>
              <button
                onClick={() => setEditorSection("SOCIAL")}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  editorSection === "SOCIAL"
                    ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>Instagram & WhatsApp</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </button>
            </div>

            {/* Sub-Section 1: Colors & Palette */}
            {editorSection === "COLORS" && (
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900">Color System & Surfaces</h3>
                  <p className="text-[11px] text-slate-500">Fine-tune the brand accents, store backdrop, and card styling.</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Primary Color</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={themeConfig.primaryColor}
                        onChange={(e) => setThemeConfig({ ...themeConfig, primaryColor: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={themeConfig.primaryColor}
                        onChange={(e) => setThemeConfig({ ...themeConfig, primaryColor: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Accent / Action Color</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={themeConfig.accentColor}
                        onChange={(e) => setThemeConfig({ ...themeConfig, accentColor: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={themeConfig.accentColor}
                        onChange={(e) => setThemeConfig({ ...themeConfig, accentColor: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Store Background</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={customOverrides.backgroundColor}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, backgroundColor: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={customOverrides.backgroundColor}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, backgroundColor: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Card / Surface Bg</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={customOverrides.cardBg}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, cardBg: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={customOverrides.cardBg}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, cardBg: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Headline Text Color</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={customOverrides.textColor}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, textColor: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={customOverrides.textColor}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, textColor: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Muted Text Color</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={customOverrides.textMuted}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, textMuted: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={customOverrides.textMuted}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, textMuted: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Top Logo Bar Bg</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={customOverrides.headerBg || "#FFFFFF"}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, headerBg: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={customOverrides.headerBg || "#FFFFFF"}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, headerBg: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Footer Bar Bg</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={customOverrides.footerBg || "#222222"}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, footerBg: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={customOverrides.footerBg || "#222222"}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, footerBg: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Swatch Presets */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="block font-bold text-slate-700 mb-2">Popular Color Harmonies</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { name: "Aithrithi Maroon Pro", p: "#58111A", a: "#DEB660", bg: "#FFFFFF", card: "#FFFFFF", text: "#191919", header: "#FFFFFF", footer: "#222222" },
                      { name: "Navy & Blue", p: "#0A192F", a: "#2563EB", bg: "#F8FAFC", card: "#FFFFFF", text: "#0F172A", header: "#FFFFFF", footer: "#0A192F" },
                      { name: "Monochrome Dark", p: "#09090B", a: "#18181B", bg: "#FAFAFA", card: "#FFFFFF", text: "#09090B", header: "#FFFFFF", footer: "#09090B" },
                      { name: "Organic Forest", p: "#064E3B", a: "#059669", bg: "#F0FDF4", card: "#FFFFFF", text: "#064E3B", header: "#FFFFFF", footer: "#064E3B" },
                      { name: "Royal Gold", p: "#451A03", a: "#D97706", bg: "#FFFBEB", card: "#FFFFFF", text: "#451A03", header: "#FFFFFF", footer: "#451A03" },
                      { name: "Berry Rose", p: "#4C0519", a: "#BE123C", bg: "#FFF1F2", card: "#FFFFFF", text: "#4C0519", header: "#FFFFFF", footer: "#4C0519" },
                    ].map((sw, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setThemeConfig({ ...themeConfig, primaryColor: sw.p, accentColor: sw.a });
                          setCustomOverrides({
                            ...customOverrides,
                            backgroundColor: sw.bg,
                            cardBg: sw.card,
                            textColor: sw.text,
                            headerBg: sw.header,
                            footerBg: sw.footer,
                          });
                        }}
                        className="p-2 border border-slate-200 rounded-lg hover:border-blue-400 text-left transition-all bg-white"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: sw.p }} />
                          <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: sw.a }} />
                        </div>
                        <span className="text-[10px] font-bold text-slate-700 truncate block">{sw.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-Section 2: Typography & Shapes */}
            {editorSection === "TYPOGRAPHY" && (
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900">Typography & Border Radii</h3>
                  <p className="text-[11px] text-slate-500">Define the global font style and corner roundness.</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Primary Font Family</label>
                  <select
                    value={themeConfig.fontFamily}
                    onChange={(e) => setThemeConfig({ ...themeConfig, fontFamily: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {fontOptions.map((f, i) => (
                      <option key={i} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Button Corner Curvature</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: "Sharp", value: "rounded-none" },
                      { label: "Rounded", value: "rounded-md" },
                      { label: "Soft Curve", value: "rounded-xl" },
                      { label: "Full Pill", value: "rounded-full" },
                    ].map((b, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCustomOverrides({ ...customOverrides, buttonRadius: b.value })}
                        className={`py-2 px-1 text-center font-bold text-[11px] border rounded-lg transition-all ${
                          customOverrides.buttonRadius === b.value
                            ? "bg-[#0A192F] text-white border-[#0A192F]"
                            : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Badge Curvature</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: "Sharp Square", value: "rounded-none" },
                      { label: "Soft Badge", value: "rounded-md" },
                      { label: "Full Pill", value: "rounded-full" },
                    ].map((b, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCustomOverrides({ ...customOverrides, badgeRadius: b.value })}
                        className={`py-2 px-1 text-center font-bold text-[11px] border rounded-lg transition-all ${
                          customOverrides.badgeRadius === b.value
                            ? "bg-[#0A192F] text-white border-[#0A192F]"
                            : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-Section 3: Hero Banner */}
            {editorSection === "HERO" && (
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900">Homepage Hero Banner</h3>
                  <p className="text-[11px] text-slate-500">
                    Customize hero headline, CTA button, PNG title overlay, and separate Desktop &amp; Mobile background images.
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Headline Text</label>
                  <input
                    type="text"
                    value={themeConfig.bannerHeadline || ""}
                    onChange={(e) => setThemeConfig({ ...themeConfig, bannerHeadline: e.target.value })}
                    placeholder="Hero headline (optional when using PNG title or clean banner)"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
                  />
                </div>

                {/* Hero Title Position & Show/Hide Controls */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Hero Title Position</label>
                    <select
                      value={customOverrides.heroTitlePosition || "center"}
                      onChange={(e) =>
                        setCustomOverrides({
                          ...customOverrides,
                          heroTitlePosition: e.target.value,
                          showHeroTitle: e.target.value !== "hidden",
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold bg-white cursor-pointer"
                    >
                      <option value="center">Centered (Default)</option>
                      <option value="top">Top</option>
                      <option value="bottom">Bottom (Above Button)</option>
                      <option value="left">Left Aligned</option>
                      <option value="right">Right Aligned</option>
                      <option value="hidden">Hidden (Remove Title / Clean Image)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Hero Title Visibility</label>
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="checkbox"
                        id="showHeroTitleCheckbox"
                        checked={customOverrides.showHeroTitle !== false && customOverrides.heroTitlePosition !== "hidden"}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            showHeroTitle: e.target.checked,
                            heroTitlePosition: e.target.checked
                              ? (customOverrides.heroTitlePosition === "hidden" ? "center" : customOverrides.heroTitlePosition || "center")
                              : "hidden",
                          })
                        }
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <label htmlFor="showHeroTitleCheckbox" className="text-xs text-slate-600 cursor-pointer">
                        Display Title &amp; Description
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Subheadline Description</label>
                  <textarea
                    rows={2}
                    value={themeConfig.bannerSubheadline || ""}
                    onChange={(e) => setThemeConfig({ ...themeConfig, bannerSubheadline: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">CTA Button Label</label>
                    <input
                      type="text"
                      value={customOverrides.ctaPrimary || ""}
                      onChange={(e) => setCustomOverrides({ ...customOverrides, ctaPrimary: e.target.value })}
                      placeholder="SHOP NOW"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">CTA Destination Link</label>
                    <input
                      type="text"
                      value={themeConfig.heroCtaLink || "/shop"}
                      onChange={(e) => setThemeConfig({ ...themeConfig, heroCtaLink: e.target.value })}
                      placeholder="/shop"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Dual Desktop + Mobile Hero Background Image Uploads */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3.5">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-xs">
                      Hero Background Images (Desktop &amp; Mobile UI)
                    </h4>
                    <p className="text-[10.5px] text-slate-500">
                      Upload separate crisp background photography for widescreen Desktop and vertical Mobile screens.
                    </p>
                  </div>

                  {/* Desktop Background Image */}
                  <div className="space-y-1.5 bg-white p-3 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Monitor className="w-3.5 h-3.5 text-slate-600" />
                        <span>Desktop Hero Background</span>
                      </label>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSlideIndex(null);
                            setEditingCropField("desktop");
                            setCropperTargetUrl(themeConfig.bannerImageUrl || "");
                            setIsCropperOpen(true);
                          }}
                          className="cursor-pointer text-[10px] font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1"
                        >
                          <Crop className="w-3 h-3" />
                          <span>Crop &amp; Resize</span>
                        </button>

                        <label className="cursor-pointer text-[10px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">
                          {isUploadingHero ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Upload className="w-3 h-3" />
                          )}
                          <span>{isUploadingHero ? "Uploading..." : "Upload Desktop"}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setIsUploadingHero(true);
                              try {
                                const data = new FormData();
                                data.append("file", file);
                                const res = await fetch("/api/admin/media", { method: "POST", body: data });
                                const result = await res.json();
                                if (result.success && result.url) {
                                  setThemeConfig({ ...themeConfig, bannerImageUrl: result.url });
                                  setCustomOverrides((prev: any) => {
                                    const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
                                    if (slides.length === 1) {
                                      slides[0] = { ...slides[0], mediaUrl: result.url, mediaType: "image" };
                                      return { ...prev, heroSlides: slides };
                                    }
                                    return prev;
                                  });
                                }
                              } catch (err) {
                                console.error(err);
                              } finally {
                                setIsUploadingHero(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={themeConfig.bannerImageUrl || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setThemeConfig({ ...themeConfig, bannerImageUrl: val });
                        setCustomOverrides((prev: any) => {
                          const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
                          if (slides.length === 1) {
                            slides[0] = { ...slides[0], mediaUrl: val };
                            return { ...prev, heroSlides: slides };
                          }
                          return prev;
                        });
                      }}
                      placeholder="https://..."
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-mono"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {heroImagePresets.map((preset, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setThemeConfig({ ...themeConfig, bannerImageUrl: preset.url });
                            setCustomOverrides((prev: any) => {
                              const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
                              if (slides.length === 1) {
                                slides[0] = { ...slides[0], mediaUrl: preset.url };
                                return { ...prev, heroSlides: slides };
                              }
                              return prev;
                            });
                          }}
                          className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] text-slate-700 font-semibold"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mobile Background Image */}
                  <div className="space-y-1.5 bg-white p-3 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-slate-600" />
                        <span>Mobile Hero Background (Portrait)</span>
                      </label>
                      <div className="flex items-center gap-2.5">
                        {customOverrides.heroMobileImageUrl && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSlideIndex(null);
                                setEditingCropField("mobile");
                                setCropperTargetUrl(customOverrides.heroMobileImageUrl || "");
                                setIsCropperOpen(true);
                              }}
                              className="cursor-pointer text-[10px] font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1"
                            >
                              <Crop className="w-3 h-3" />
                              <span>Crop</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCustomOverrides((prev: any) => {
                                  const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
                                  if (slides.length === 1) slides[0] = { ...slides[0], mobileImageUrl: "" };
                                  return { ...prev, heroMobileImageUrl: "", ...(slides.length === 1 ? { heroSlides: slides } : {}) };
                                })
                              }
                              className="cursor-pointer text-[10px] font-bold text-rose-600 hover:underline"
                            >
                              Clear
                            </button>
                          </>
                        )}
                        <label className="cursor-pointer text-[10px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">
                          {isUploadingMobileHero ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Upload className="w-3 h-3" />
                          )}
                          <span>{isUploadingMobileHero ? "Uploading..." : "Upload Mobile"}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setIsUploadingMobileHero(true);
                              try {
                                const data = new FormData();
                                data.append("file", file);
                                const res = await fetch("/api/admin/media", { method: "POST", body: data });
                                const result = await res.json();
                                if (result.success && result.url) {
                                  setCustomOverrides((prev: any) => {
                                    const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
                                    if (slides.length === 1) {
                                      slides[0] = { ...slides[0], mobileImageUrl: result.url };
                                    }
                                    return {
                                      ...prev,
                                      heroMobileImageUrl: result.url,
                                      ...(slides.length === 1 ? { heroSlides: slides } : {}),
                                    };
                                  });
                                }
                              } catch (err) {
                                console.error(err);
                              } finally {
                                setIsUploadingMobileHero(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={customOverrides.heroMobileImageUrl || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomOverrides((prev: any) => {
                          const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
                          if (slides.length === 1) slides[0] = { ...slides[0], mobileImageUrl: val };
                          return { ...prev, heroMobileImageUrl: val, ...(slides.length === 1 ? { heroSlides: slides } : {}) };
                        });
                      }}
                      placeholder="Optional separate mobile hero image URL (defaults to desktop if empty)"
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-mono"
                    />
                  </div>
                </div>

                {/* PNG Hero Title & Responsive Desktop/Mobile Adjuster */}
                <div className="pt-2">
                  <HeroPngTitleEditor
                    desktopBgUrl={
                      themeConfig.bannerImageUrl ||
                      (Array.isArray(customOverrides.heroSlides) && customOverrides.heroSlides[0]?.mediaUrl) ||
                      activeThemeObj.hero.imageUrl
                    }
                    mobileBgUrl={customOverrides.heroMobileImageUrl || ""}
                    titleImageUrl={customOverrides.heroTitleImageUrl || ""}
                    desktopConfig={customOverrides.heroTitleDesktop}
                    mobileConfig={customOverrides.heroTitleMobile}
                    titleShadow={customOverrides.heroTitleShadow !== false}
                    ctaLabel={customOverrides.ctaPrimary || "SHOP COLLECTION"}
                    onChange={(patch) => {
                      setCustomOverrides((prev: any) => {
                        const slides = Array.isArray(prev.heroSlides) ? [...prev.heroSlides] : [];
                        if (slides.length === 1) {
                          slides[0] = {
                            ...slides[0],
                            ...(patch.titleImageUrl !== undefined ? { titleImageUrl: patch.titleImageUrl } : {}),
                            ...(patch.mobileImageUrl !== undefined ? { mobileImageUrl: patch.mobileImageUrl } : {}),
                            ...(patch.desktopTitleConfig !== undefined ? { desktopTitleConfig: patch.desktopTitleConfig } : {}),
                            ...(patch.mobileTitleConfig !== undefined ? { mobileTitleConfig: patch.mobileTitleConfig } : {}),
                            ...(patch.titleShadow !== undefined ? { titleShadow: patch.titleShadow } : {}),
                          };
                        }
                        return {
                          ...prev,
                          ...(patch.titleImageUrl !== undefined ? { heroTitleImageUrl: patch.titleImageUrl } : {}),
                          ...(patch.mobileImageUrl !== undefined ? { heroMobileImageUrl: patch.mobileImageUrl } : {}),
                          ...(patch.desktopTitleConfig !== undefined ? { heroTitleDesktop: patch.desktopTitleConfig } : {}),
                          ...(patch.mobileTitleConfig !== undefined ? { heroTitleMobile: patch.mobileTitleConfig } : {}),
                          ...(patch.titleShadow !== undefined ? { heroTitleShadow: patch.titleShadow } : {}),
                          ...(slides.length === 1 ? { heroSlides: slides } : {}),
                        };
                      });
                    }}
                  />
                </div>

                {/* HERO BANNER ADS & SLIDER (IMAGES & VIDEO) */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Hero Banner Slides (Two-Way Synced)</h4>
                      <p className="text-[10px] text-slate-500">
                        {Array.isArray(customOverrides.heroSlides) ? customOverrides.heroSlides.length : 0} active slide(s) synced with storefront hero carousel.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddThemeSlide}
                      className="px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold text-[11px] border border-purple-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Slide</span>
                    </button>
                  </div>

                  {Array.isArray(customOverrides.heroSlides) && customOverrides.heroSlides.length > 0 && (
                    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                      {customOverrides.heroSlides.map((slide: any, idx: number) => {
                        const isUploading = uploadingThemeSlideIndex === idx;
                        const isUploadingSlideMob = uploadingSlideMobileIndex === idx;
                        const isUploadingSlidePng = uploadingSlidePngIndex === idx;

                        return (
                          <div
                            key={slide.id || idx}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-extrabold text-[11px] text-slate-800">
                                Slide #{idx + 1} ({slide.mediaType === "video" ? "Video" : "Image"})
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateThemeSlide(
                                      idx,
                                      "mediaType",
                                      slide.mediaType === "video" ? "image" : "video"
                                    )
                                  }
                                  className="px-2 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-slate-700"
                                >
                                  {slide.mediaType === "video" ? "Switch to Image" : "Switch to Video"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteThemeSlide(idx)}
                                  className="p-1 rounded text-rose-600 hover:bg-rose-50"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {/* Slide Desktop Background */}
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-slate-600 block">
                                Desktop {slide.mediaType === "video" ? "Video" : "Background Image"}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {slide.mediaType !== "video" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSlideIndex(idx);
                                      setEditingCropField("desktop");
                                      setCropperTargetUrl(slide.mediaUrl || "");
                                      setIsCropperOpen(true);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-purple-700 hover:bg-purple-50 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    <Crop className="w-3 h-3" />
                                    <span>Crop</span>
                                  </button>
                                )}
                                <label className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0">
                                  {isUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                                  <span>Upload Desktop</span>
                                  <input
                                    type="file"
                                    accept={slide.mediaType === "video" ? "video/*" : "image/*"}
                                    className="hidden"
                                    onChange={(e) => {
                                      if (e.target.files?.[0]) {
                                        handleThemeSlideFileUpload(e.target.files[0], idx);
                                      }
                                    }}
                                  />
                                </label>
                                <input
                                  type="text"
                                  value={slide.mediaUrl || ""}
                                  onChange={(e) => handleUpdateThemeSlide(idx, "mediaUrl", e.target.value)}
                                  placeholder="Desktop image/video URL"
                                  className="flex-1 px-2 py-1 border border-slate-200 rounded-lg text-[10.5px] font-mono bg-white"
                                />
                              </div>
                            </div>

                            {/* Slide Mobile Background (Separate Mobile UI Image) */}
                            {slide.mediaType !== "video" && (
                              <div className="space-y-1">
                                <span className="text-[10px] font-bold text-slate-600 block">
                                  Mobile Portrait Background (Optional)
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {slide.mobileImageUrl && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingSlideIndex(idx);
                                        setEditingCropField("mobile");
                                        setCropperTargetUrl(slide.mobileImageUrl || "");
                                        setIsCropperOpen(true);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-purple-700 hover:bg-purple-50 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                                    >
                                      <Crop className="w-3 h-3" />
                                      <span>Crop</span>
                                    </button>
                                  )}
                                  <label className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0">
                                    {isUploadingSlideMob ? <Loader2 className="w-3 h-3 animate-spin" /> : <Smartphone className="w-3 h-3" />}
                                    <span>Upload Mobile</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        setUploadingSlideMobileIndex(idx);
                                        try {
                                          const fd = new FormData();
                                          fd.append("file", file);
                                          const res = await fetch("/api/admin/media", { method: "POST", body: fd });
                                          const r = await res.json();
                                          if (r.success && r.url) {
                                            handleUpdateThemeSlide(idx, "mobileImageUrl", r.url);
                                          }
                                        } finally {
                                          setUploadingSlideMobileIndex(null);
                                        }
                                      }}
                                    />
                                  </label>
                                  <input
                                    type="text"
                                    value={slide.mobileImageUrl || ""}
                                    onChange={(e) => handleUpdateThemeSlide(idx, "mobileImageUrl", e.target.value)}
                                    placeholder="Mobile image URL (optional)"
                                    className="flex-1 px-2 py-1 border border-slate-200 rounded-lg text-[10.5px] font-mono bg-white"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Slide PNG Title Graphic (Optional) */}
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-slate-600 block">
                                Slide PNG Title Overlay (Optional)
                              </span>
                              <div className="flex items-center gap-1.5">
                                <label className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-indigo-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0">
                                  {isUploadingSlidePng ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                                  <span>Upload PNG</span>
                                  <input
                                    type="file"
                                    accept="image/png,image/webp,image/svg+xml,.png"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      setUploadingSlidePngIndex(idx);
                                      try {
                                        const fd = new FormData();
                                        fd.append("file", file);
                                        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
                                        const r = await res.json();
                                        if (r.success && r.url) {
                                          handleUpdateThemeSlide(idx, "titleImageUrl", r.url);
                                        }
                                      } finally {
                                        setUploadingSlidePngIndex(null);
                                      }
                                    }}
                                  />
                                </label>
                                <input
                                  type="text"
                                  value={slide.titleImageUrl || ""}
                                  onChange={(e) => handleUpdateThemeSlide(idx, "titleImageUrl", e.target.value)}
                                  placeholder="PNG title URL (inherits global PNG if empty)"
                                  className="flex-1 px-2 py-1 border border-slate-200 rounded-lg text-[10.5px] font-mono bg-white"
                                />
                              </div>
                            </div>

                            <input
                              type="text"
                              value={slide.title || ""}
                              onChange={(e) => handleUpdateThemeSlide(idx, "title", e.target.value)}
                              placeholder="Slide title (optional)"
                              className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-[11px] font-bold"
                            />

                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={slide.ctaText || ""}
                                onChange={(e) => handleUpdateThemeSlide(idx, "ctaText", e.target.value)}
                                placeholder="Button text"
                                className="px-2 py-1 border border-slate-200 rounded bg-white text-[11px]"
                              />
                              <input
                                type="text"
                                value={slide.ctaLink || ""}
                                onChange={(e) => handleUpdateThemeSlide(idx, "ctaLink", e.target.value)}
                                placeholder="Destination link"
                                className="px-2 py-1 border border-slate-200 rounded bg-white text-[11px] font-mono"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Sub-Section 4: Top Announcement Bar */}
            {editorSection === "ANNOUNCEMENT" && (
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900">Top Announcement Banner</h3>
                  <p className="text-[11px] text-slate-500">Configure promotional alerts, free shipping reminders, and sales.</p>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-bold text-slate-800">Show Announcement Bar</span>
                  <input
                    type="checkbox"
                    checked={themeConfig.showAnnouncementBar}
                    onChange={(e) => setThemeConfig({ ...themeConfig, showAnnouncementBar: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Announcement Message</label>
                  <input
                    type="text"
                    value={themeConfig.announcementBarText || ""}
                    onChange={(e) => setThemeConfig({ ...themeConfig, announcementBarText: e.target.value })}
                    placeholder="Announcement bar message"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Banner Background</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={customOverrides.announcementBg || "#0A192F"}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, announcementBg: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={customOverrides.announcementBg || "#0A192F"}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, announcementBg: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Banner Text Color</label>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1 bg-slate-50">
                      <input
                        type="color"
                        value={customOverrides.announcementTextColor || "#FFFFFF"}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, announcementTextColor: e.target.value })}
                        className="w-7 h-7 rounded border-none cursor-pointer p-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={customOverrides.announcementTextColor || "#FFFFFF"}
                        onChange={(e) => setCustomOverrides({ ...customOverrides, announcementTextColor: e.target.value })}
                        className="w-full text-xs font-mono bg-transparent outline-none uppercase"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-Section 5: Trust Badges */}
            {editorSection === "TRUST" && (
              <div className="p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-slate-900">Value & Trust Badges</h3>
                    <p className="text-[11px] text-slate-500">Add, remove, and customize your storefront guarantee badges and icons.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddTrustBadge}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition shadow-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Badge</span>
                  </button>
                </div>

                {/* Visibility Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white shadow-2xs">
                  <div>
                    <span className="font-bold text-slate-800 block text-xs">Display Trust Badges Section</span>
                    <span className="text-[11px] text-slate-500">Show or hide the trust guarantee strip on homepage and footer.</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={customOverrides.showTrustBadges !== false}
                      onChange={(e) =>
                        setCustomOverrides({ ...customOverrides, showTrustBadges: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Quick Actions / Reset Header */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-500">
                    Active Badges ({((customOverrides.trustBadges) || []).length})
                  </span>
                  <button
                    type="button"
                    onClick={handleResetAithrithiBadges}
                    className="text-[11px] font-bold text-rose-700 hover:text-rose-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset to Aithrithi Default Badges</span>
                  </button>
                </div>

                {/* Badges List */}
                <div className="space-y-3">
                  {(!customOverrides.trustBadges || customOverrides.trustBadges.length === 0) ? (
                    <div className="p-6 border-2 border-dashed border-slate-200 rounded-xl text-center space-y-2 bg-slate-50/50">
                      <Shield className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-bold text-slate-700">No Trust Badges Configured</p>
                      <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                        Add value guarantees like express delivery, handcrafted authenticity, or 7-day exchange to build buyer confidence.
                      </p>
                      <button
                        type="button"
                        onClick={handleAddTrustBadge}
                        className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add First Badge</span>
                      </button>
                    </div>
                  ) : (
                    (customOverrides.trustBadges || []).map((badge: any, i: number) => (
                      <div
                        key={i}
                        className="p-3.5 border border-slate-200 rounded-xl space-y-2.5 bg-white shadow-2xs hover:border-slate-300 transition-all"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-extrabold text-[10px] flex items-center justify-center">
                              {i + 1}
                            </span>
                            <span className="font-bold text-[11px] text-slate-800 truncate max-w-[150px]">
                              {badge.title || `Badge #${i + 1}`}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {/* Reorder Up / Down */}
                            <button
                              type="button"
                              onClick={() => handleMoveTrustBadge(i, "up")}
                              disabled={i === 0}
                              className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 disabled:opacity-25 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveTrustBadge(i, "down")}
                              disabled={i === (customOverrides.trustBadges.length - 1)}
                              className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 disabled:opacity-25 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete / Remove Badge Button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteTrustBadge(i)}
                              className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                              title="Remove Badge"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Icon & Details Form */}
                        <div className="space-y-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Badge Icon</label>
                            <select
                              value={badge.icon || "check"}
                              onChange={(e) => handleUpdateTrustBadge(i, "icon", e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 font-medium focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                            >
                              <option value="award">🎖️ Award (Artisanal Heritage / Certified Genuine)</option>
                              <option value="truck">🚚 Truck (Express Doorstep Delivery)</option>
                              <option value="heart">❤️ Heart (Pure Handloom / Loved by Customers)</option>
                              <option value="refresh">🔄 Refresh (7-Day Easy Exchange / Doorstep Return)</option>
                              <option value="shield">🛡️ Shield (Safe & Encrypted 256-bit Checkout)</option>
                              <option value="sparkles">✨ Sparkles (Haute Couture / Festive Royale)</option>
                              <option value="lock">🔒 Lock (100% Secure & Private)</option>
                              <option value="check">✅ Checkmark (Verified Quality Inspection)</option>
                            </select>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">Title</label>
                              <input
                                type="text"
                                value={badge.title || ""}
                                onChange={(e) => handleUpdateTrustBadge(i, "title", e.target.value)}
                                placeholder="e.g. Artisanal Heritage"
                                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50/50 font-bold focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">Subtitle</label>
                              <input
                                type="text"
                                value={badge.subtitle || ""}
                                onChange={(e) => handleUpdateTrustBadge(i, "subtitle", e.target.value)}
                                placeholder="e.g. Handcrafted by master artisans"
                                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50/50 font-medium focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}

                  {/* Add Badge Button below list if badges exist */}
                  {(customOverrides.trustBadges || []).length > 0 && (
                    <button
                      type="button"
                      onClick={handleAddTrustBadge}
                      className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/50 text-slate-700 hover:text-blue-700 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Another Trust Badge</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Sub-Section 6: Branding & Footer */}
            {editorSection === "FOOTER" && (
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900">Brand Logos, Contact &amp; Footer</h3>
                  <p className="text-[11px] text-slate-500">Two-way synced with Store Header, Footer, and General Settings.</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Store / Brand Name</label>
                  <input
                    type="text"
                    value={themeConfig.brandName || ""}
                    onChange={(e) => setThemeConfig({ ...themeConfig, brandName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-bold text-slate-700">Header Logo URL</label>
                      <label className="cursor-pointer text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1">
                        {isUploadingBrandLogo ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setIsUploadingBrandLogo(true);
                            try {
                              const fd = new FormData();
                              fd.append("file", f);
                              const res = await fetch("/api/admin/media", { method: "POST", body: fd });
                              const d = await res.json();
                              if (d.success && d.url) setThemeConfig({ ...themeConfig, logoUrl: d.url });
                            } finally {
                              setIsUploadingBrandLogo(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={themeConfig.logoUrl || ""}
                      onChange={(e) => setThemeConfig({ ...themeConfig, logoUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] font-mono"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-bold text-slate-700">Footer Logo URL</label>
                      <label className="cursor-pointer text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1">
                        {isUploadingFooterLogo ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setIsUploadingFooterLogo(true);
                            try {
                              const fd = new FormData();
                              fd.append("file", f);
                              const res = await fetch("/api/admin/media", { method: "POST", body: fd });
                              const d = await res.json();
                              if (d.success && d.url) setCustomOverrides({ ...customOverrides, footerLogoUrl: d.url });
                            } finally {
                              setIsUploadingFooterLogo(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={customOverrides.footerLogoUrl || ""}
                      onChange={(e) => setCustomOverrides({ ...customOverrides, footerLogoUrl: e.target.value })}
                      placeholder="Uses Header Logo if empty"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={customOverrides.supportEmail || themeConfig.supportEmail || ""}
                    onChange={(e) =>
                      setCustomOverrides({ ...customOverrides, supportEmail: e.target.value })
                    }
                    placeholder="info@aithrithi.in"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Footer Copyright Notice</label>
                  <textarea
                    rows={2}
                    value={themeConfig.footerText || ""}
                    onChange={(e) => setThemeConfig({ ...themeConfig, footerText: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            )}

            {/* Sub-Section 7: Instagram & WhatsApp Social Integration */}
            {editorSection === "SOCIAL" && (
              <div className="p-5 space-y-6 text-xs">
                {/* 1. WHATSAPP FLOATING BUTTON CONTROLS */}
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-xs">
                        <MessageCircle className="w-4 h-4 fill-white" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-xs">WhatsApp Floating Concierge</h4>
                        <p className="text-[10.5px] text-slate-500">Enable 1-tap buyer chat on all storefront pages</p>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customOverrides.showWhatsAppButton !== false}
                        onChange={(e) =>
                          setCustomOverrides({ ...customOverrides, showWhatsAppButton: e.target.checked })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#25D366]"></div>
                    </label>
                  </div>

                  <div className="space-y-3 pt-1 border-t border-emerald-100">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        WhatsApp Phone Number (with Country Code) *
                      </label>
                      <input
                        type="text"
                        value={customOverrides.whatsappNumber || themeConfig.supportPhone || "+91 94965 90984"}
                        onChange={(e) =>
                          setCustomOverrides({ ...customOverrides, whatsappNumber: e.target.value })
                        }
                        placeholder="+91 98765 43210"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Pre-filled Greeting Message
                      </label>
                      <textarea
                        rows={2}
                        value={
                          customOverrides.whatsappMessage ||
                          "Hello Aithrithi! I would like to inquire about your handcrafted collection."
                        }
                        onChange={(e) =>
                          setCustomOverrides({ ...customOverrides, whatsappMessage: e.target.value })
                        }
                        placeholder="Message that automatically populates when a buyer taps WhatsApp"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Tooltip Text</label>
                        <input
                          type="text"
                          value={customOverrides.whatsappTooltip || "Chat with Style Concierge"}
                          onChange={(e) =>
                            setCustomOverrides({ ...customOverrides, whatsappTooltip: e.target.value })
                          }
                          placeholder="Chat with Style Concierge"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Position on Screen</label>
                        <select
                          value={customOverrides.whatsappPosition || "bottom-right"}
                          onChange={(e) =>
                            setCustomOverrides({ ...customOverrides, whatsappPosition: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white"
                        >
                          <option value="bottom-right">Bottom-Right (Standard)</option>
                          <option value="bottom-left">Bottom-Left</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">Positioned above mobile navigation bar</span>
                      <a
                        href={`https://wa.me/${(customOverrides.whatsappNumber || themeConfig.supportPhone || "+919496590984").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(customOverrides.whatsappMessage || "Hello Aithrithi!")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Test WhatsApp Link</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* 2. INSTAGRAM PROFILE & SECTION CONTROLS */}
                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/30 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600 text-white flex items-center justify-center shadow-xs">
                        <Instagram className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-xs">Instagram Profile & Integration</h4>
                        <p className="text-[10.5px] text-slate-500">Connect your Instagram page and storefront gallery</p>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customOverrides.showInstagramSection !== false}
                        onChange={(e) =>
                          setCustomOverrides({ ...customOverrides, showInstagramSection: e.target.checked })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-rose-500 peer-checked:to-purple-600"></div>
                    </label>
                  </div>

                  <div className="space-y-3 pt-1 border-t border-rose-100">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Instagram Page URL *</label>
                        <input
                          type="text"
                          value={customOverrides.instagramUrl || "https://instagram.com/aithrithi.in"}
                          onChange={(e) =>
                            setCustomOverrides({ ...customOverrides, instagramUrl: e.target.value })
                          }
                          placeholder="https://instagram.com/yourbrand"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-white"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Instagram Handle</label>
                        <input
                          type="text"
                          value={customOverrides.instagramHandle || "@aithrithi.in"}
                          onChange={(e) =>
                            setCustomOverrides({ ...customOverrides, instagramHandle: e.target.value })
                          }
                          placeholder="@aithrithi.in"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Button Call-To-Action Text</label>
                        <input
                          type="text"
                          value={
                            customOverrides.instagramButtonText ||
                            `Follow ${customOverrides.instagramHandle || "@aithrithi.in"} on Instagram`
                          }
                          onChange={(e) =>
                            setCustomOverrides({ ...customOverrides, instagramButtonText: e.target.value })
                          }
                          placeholder="Follow on Instagram"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Homepage Section Title</label>
                        <input
                          type="text"
                          value={customOverrides.instagramTitle || "Atelier on Instagram"}
                          onChange={(e) =>
                            setCustomOverrides({ ...customOverrides, instagramTitle: e.target.value })
                          }
                          placeholder="Atelier on Instagram"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Section Subtitle / Hashtag</label>
                      <input
                        type="text"
                        value={
                          customOverrides.instagramSubtitle ||
                          "Tag #AithrithiDevika to be featured in our royal couture gallery"
                        }
                        onChange={(e) =>
                          setCustomOverrides({ ...customOverrides, instagramSubtitle: e.target.value })
                        }
                        placeholder="Tag #AithrithiDevika to be featured"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <a
                        href="/instagram"
                        target="_blank"
                        className="text-[11px] font-bold text-rose-700 hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Preview Live /instagram Page</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* 2.5 YOUTUBE CHANNEL LINK */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-xs">YouTube Channel Link (Footer Icon)</h4>
                    <p className="text-[10.5px] text-slate-500">Shown next to Instagram and WhatsApp in the storefront footer</p>
                  </div>
                  <input
                    type="text"
                    value={customOverrides.youtubeUrl || "https://youtube.com/@aithrithi"}
                    onChange={(e) =>
                      setCustomOverrides({ ...customOverrides, youtubeUrl: e.target.value })
                    }
                    placeholder="https://youtube.com/@yourbrand"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-white"
                  />
                </div>

                {/* 3. CURATED INSTAGRAM LOOKBOOK POSTS MANAGER */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-xs">Curated Instagram Lookbook Gallery</h4>
                      <p className="text-[10.5px] text-slate-500">
                        {Array.isArray(customOverrides.instagramPosts) ? customOverrides.instagramPosts.length : 4} post(s) shown on storefront
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddInstagramPost}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer transition shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Look</span>
                    </button>
                  </div>

                  {/* List of Posts */}
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {(customOverrides.instagramPosts || [
                      {
                        id: "ig-1",
                        imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80",
                        caption: "Crimson Zari Kanjivaram Silk Saree · Devika's signature handloom edition draped with royal elegance.",
                        likes: "4.8k",
                        postUrl: customOverrides.instagramUrl || "https://instagram.com/aithrithi.in",
                        category: "Handloom Saree",
                        isVideo: false,
                      },
                      {
                        id: "ig-2",
                        imageUrl: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80",
                        caption: "Pure Tussar Silk Saree in Raw Honey Gold · Handwoven with generational heritage craftsmanship.",
                        likes: "3.2k",
                        postUrl: customOverrides.instagramUrl || "https://instagram.com/aithrithi.in",
                        category: "Tussar Silk",
                        isVideo: true,
                      },
                      {
                        id: "ig-3",
                        imageUrl: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
                        caption: "Festive Embroidered Kurti Set with Banarasi Dupatta · Styled for grand celebrations.",
                        likes: "2.9k",
                        postUrl: customOverrides.instagramUrl || "https://instagram.com/aithrithi.in",
                        category: "Designer Kurti",
                        isVideo: false,
                      },
                      {
                        id: "ig-4",
                        imageUrl: "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80",
                        caption: "Regal Emerald Green Chanderi Silk · Delicate zari motifs finished by hand.",
                        likes: "5.1k",
                        postUrl: customOverrides.instagramUrl || "https://instagram.com/aithrithi.in",
                        category: "Chanderi Silk",
                        isVideo: true,
                      },
                    ]).map((post: any, idx: number) => {
                      const isUploading = uploadingIgIndex === idx;

                      return (
                        <div
                          key={post.id || idx}
                          className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5 shadow-2xs hover:border-slate-300 transition"
                        >
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                            <span className="font-extrabold text-[11px] text-slate-800 flex items-center gap-1.5">
                              <Instagram className="w-3.5 h-3.5 text-rose-500" />
                              <span>Look #{idx + 1} {post.isVideo ? "(Reel)" : "(Photo)"}</span>
                            </span>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateInstagramPost(idx, "isVideo", !post.isVideo)
                                }
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border transition ${
                                  post.isVideo
                                    ? "bg-purple-50 text-purple-700 border-purple-200"
                                    : "bg-slate-50 text-slate-600 border-slate-200"
                                }`}
                              >
                                {post.isVideo ? "Reel Video" : "Static Photo"}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleMoveInstagramPost(idx, "up")}
                                disabled={idx === 0}
                                className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveInstagramPost(idx, "down")}
                                disabled={
                                  idx === ((customOverrides.instagramPosts?.length || 4) - 1)
                                }
                                className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteInstagramPost(idx)}
                                className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Delete Look"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                            {/* Thumbnail preview */}
                            <div className="sm:col-span-3 aspect-[4/5] rounded-lg overflow-hidden border border-slate-200 bg-slate-50 relative">
                              {post.imageUrl ? (
                                <img
                                  src={post.imageUrl}
                                  alt="Preview"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                  <ImageIcon className="w-6 h-6" />
                                </div>
                              )}
                              <label className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer text-[10px] font-bold">
                                <Upload className="w-4 h-4 mb-0.5" />
                                <span>Change</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleUploadIgImage(e, idx)}
                                  className="hidden"
                                />
                              </label>
                            </div>

                            {/* Inputs */}
                            <div className="sm:col-span-9 space-y-2">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Image URL or Direct Upload
                                </label>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={post.imageUrl || ""}
                                    onChange={(e) =>
                                      handleUpdateInstagramPost(idx, "imageUrl", e.target.value)
                                    }
                                    placeholder="https://..."
                                    className="flex-1 px-2.5 py-1 text-xs border border-slate-200 rounded-lg font-mono"
                                  />
                                  <label className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10.5px] cursor-pointer flex items-center gap-1 flex-shrink-0">
                                    {isUploading ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Upload className="w-3 h-3" />
                                    )}
                                    <span>Upload from PC</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => handleUploadIgImage(e, idx)}
                                      className="hidden"
                                      disabled={isUploading}
                                    />
                                  </label>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                    Likes Display
                                  </label>
                                  <input
                                    type="text"
                                    value={post.likes || "2.5k"}
                                    onChange={(e) =>
                                      handleUpdateInstagramPost(idx, "likes", e.target.value)
                                    }
                                    placeholder="e.g. 4.8k"
                                    className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-lg"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                    Category / Look Tag
                                  </label>
                                  <input
                                    type="text"
                                    value={post.category || "Handloom Saree"}
                                    onChange={(e) =>
                                      handleUpdateInstagramPost(idx, "category", e.target.value)
                                    }
                                    placeholder="e.g. Banarasi Silk"
                                    className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-lg"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Post Caption / Details
                                </label>
                                <input
                                  type="text"
                                  value={post.caption || ""}
                                  onChange={(e) =>
                                    handleUpdateInstagramPost(idx, "caption", e.target.value)
                                  }
                                  placeholder="Brief description for hover cards"
                                  className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-lg"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 7. SECTIONS, BANNERS & TWO-WAY MENUS */}
            {editorSection === "SECTIONS" && (
              <div className="space-y-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-sm">
                    Homepage Sections, Editorial Banners & Menus (Two-Way Sync)
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Toggle homepage blocks, customize section headings, edit mid-page & callout banners, and manage Header / Footer navigation menus synced directly with the live storefront.
                  </p>
                </div>

                {/* A. Homepage Section Visibility & Headings */}
                <div className="space-y-3 border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    1. Homepage Sections & Titles
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      { key: "showQuickChips", label: "Quick Filter Chips Row" },
                      { key: "showCategoriesSection", label: "Product Categories Grid" },
                      { key: "showPromoAds", label: "Mid-Page Promo Ad Cards" },
                      { key: "showFeaturedSection", label: "New Arrivals Section" },
                      { key: "showBestSellersSection", label: "Best Sellers Section" },
                      { key: "showMembershipSection", label: "VIP Membership Section (Home)" },
                    ].map((item) => {
                      const hs = customOverrides.homepageSections || {};
                      const checked = hs[item.key] !== false;
                      return (
                        <label
                          key={item.key}
                          className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs cursor-pointer"
                        >
                          <span className="font-semibold text-slate-700">{item.label}</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setCustomOverrides({
                                ...customOverrides,
                                homepageSections: {
                                  ...(customOverrides.homepageSections || {}),
                                  [item.key]: e.target.checked,
                                },
                              })
                            }
                            className="w-4 h-4 accent-[#58111A]"
                          />
                        </label>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        Categories Section Title
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.categoriesTitle || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              categoriesTitle: e.target.value,
                            },
                          })
                        }
                        placeholder="Product Categories"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        Categories Subtitle
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.categoriesSubtitle || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              categoriesSubtitle: e.target.value,
                            },
                          })
                        }
                        placeholder="Explore handcrafted silhouettes..."
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        VIP Membership Section Title
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.membershipTitle || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              membershipTitle: e.target.value,
                            },
                          })
                        }
                        placeholder="VIP Boutique Membership"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        VIP Membership Subtitle
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.membershipSubtitle || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              membershipSubtitle: e.target.value,
                            },
                          })
                        }
                        placeholder="Unlock member-only pricing & free delivery"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        New Arrivals Title
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.featuredTitle || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              featuredTitle: e.target.value,
                            },
                          })
                        }
                        placeholder="New Arrivals"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        New Arrivals Subtitle
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.featuredSubtitle || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              featuredSubtitle: e.target.value,
                            },
                          })
                        }
                        placeholder="Handpicked designer creations..."
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        New Arrivals CTA Label
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.featuredCtaText || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              featuredCtaText: e.target.value,
                            },
                          })
                        }
                        placeholder="View More"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        Best Sellers Title
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.bestSellersTitle || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              bestSellersTitle: e.target.value,
                            },
                          })
                        }
                        placeholder="Best Sellers"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        Best Sellers Subtitle
                      </label>
                      <input
                        type="text"
                        value={customOverrides.homepageSections?.bestSellersSubtitle || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            homepageSections: {
                              ...(customOverrides.homepageSections || {}),
                              bestSellersSubtitle: e.target.value,
                            },
                          })
                        }
                        placeholder="Our most coveted handcrafted drapes..."
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* B. Mid-Page Editorial Banner */}
                <div className="space-y-2.5 border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      2. Mid-Page Editorial Banner
                    </p>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customOverrides.editorialBanner?.show !== false}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            editorialBanner: {
                              ...(customOverrides.editorialBanner || {}),
                              show: e.target.checked,
                            },
                          })
                        }
                        className="w-3.5 h-3.5 accent-[#58111A]"
                      />
                      Visible
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Badge</label>
                      <input
                        type="text"
                        value={customOverrides.editorialBanner?.badge || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            editorialBanner: { ...(customOverrides.editorialBanner || {}), badge: e.target.value },
                          })
                        }
                        placeholder="Aithrithi Lite · Couture Atelier"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Title</label>
                      <input
                        type="text"
                        value={customOverrides.editorialBanner?.title || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            editorialBanner: { ...(customOverrides.editorialBanner || {}), title: e.target.value },
                          })
                        }
                        placeholder="Style Within Reach"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={customOverrides.editorialBanner?.subtitle || ""}
                      onChange={(e) =>
                        setCustomOverrides({
                          ...customOverrides,
                          editorialBanner: { ...(customOverrides.editorialBanner || {}), subtitle: e.target.value },
                        })
                      }
                      placeholder="Lightweight artisanal sarees, festive designer kurtas..."
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Button Text</label>
                      <input
                        type="text"
                        value={customOverrides.editorialBanner?.ctaText || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            editorialBanner: { ...(customOverrides.editorialBanner || {}), ctaText: e.target.value },
                          })
                        }
                        placeholder="Shop Collection"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Button Link</label>
                      <input
                        type="text"
                        value={customOverrides.editorialBanner?.ctaLink || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            editorialBanner: { ...(customOverrides.editorialBanner || {}), ctaLink: e.target.value },
                          })
                        }
                        placeholder="/shop"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold text-slate-600">Background Image URL</label>
                      <label className="text-[10px] font-bold text-[#2563EB] cursor-pointer hover:underline">
                        {uploadingEditorialImg ? "Uploading..." : "Upload Image"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingEditorialImg(true);
                            try {
                              const fd = new FormData();
                              fd.append("file", f);
                              const res = await fetch("/api/admin/media", { method: "POST", body: fd });
                              const data = await res.json();
                              if (data.success && data.url) {
                                setCustomOverrides((prev: any) => ({
                                  ...prev,
                                  editorialBanner: { ...(prev.editorialBanner || {}), imageUrl: data.url },
                                }));
                              }
                            } finally {
                              setUploadingEditorialImg(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={customOverrides.editorialBanner?.imageUrl || ""}
                      onChange={(e) =>
                        setCustomOverrides({
                          ...customOverrides,
                          editorialBanner: { ...(customOverrides.editorialBanner || {}), imageUrl: e.target.value },
                        })
                      }
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                {/* C. Bottom Callout Banner */}
                <div className="space-y-2.5 border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      3. Bottom Atelier Callout Banner
                    </p>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customOverrides.calloutBanner?.show !== false}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            calloutBanner: { ...(customOverrides.calloutBanner || {}), show: e.target.checked },
                          })
                        }
                        className="w-3.5 h-3.5 accent-[#58111A]"
                      />
                      Visible
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Badge</label>
                      <input
                        type="text"
                        value={customOverrides.calloutBanner?.badge || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            calloutBanner: { ...(customOverrides.calloutBanner || {}), badge: e.target.value },
                          })
                        }
                        placeholder="Devika's Atelier · Handcrafted Elegance"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Background Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={customOverrides.calloutBanner?.bgColor || "#58111A"}
                          onChange={(e) =>
                            setCustomOverrides({
                              ...customOverrides,
                              calloutBanner: { ...(customOverrides.calloutBanner || {}), bgColor: e.target.value },
                            })
                          }
                          className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={customOverrides.calloutBanner?.bgColor || "#58111A"}
                          onChange={(e) =>
                            setCustomOverrides({
                              ...customOverrides,
                              calloutBanner: { ...(customOverrides.calloutBanner || {}), bgColor: e.target.value },
                            })
                          }
                          className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Title</label>
                    <input
                      type="text"
                      value={customOverrides.calloutBanner?.title || ""}
                      onChange={(e) =>
                        setCustomOverrides({
                          ...customOverrides,
                          calloutBanner: { ...(customOverrides.calloutBanner || {}), title: e.target.value },
                        })
                      }
                      placeholder="Woven with Devotion, Styled for Royalty"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={customOverrides.calloutBanner?.subtitle || ""}
                      onChange={(e) =>
                        setCustomOverrides({
                          ...customOverrides,
                          calloutBanner: { ...(customOverrides.calloutBanner || {}), subtitle: e.target.value },
                        })
                      }
                      placeholder="Experience the timeless allure of authentic artisanal sarees..."
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Primary Button Text</label>
                      <input
                        type="text"
                        value={customOverrides.calloutBanner?.ctaPrimaryText || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            calloutBanner: { ...(customOverrides.calloutBanner || {}), ctaPrimaryText: e.target.value },
                          })
                        }
                        placeholder="Explore Full Couture"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">Secondary Button Text</label>
                      <input
                        type="text"
                        value={customOverrides.calloutBanner?.ctaSecondaryText || ""}
                        onChange={(e) =>
                          setCustomOverrides({
                            ...customOverrides,
                            calloutBanner: { ...(customOverrides.calloutBanner || {}), ctaSecondaryText: e.target.value },
                          })
                        }
                        placeholder="Consult With Devika"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* D. Header & Footer Menu Two-Way Sync */}
                <div className="space-y-3 border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      4. Header Navigation Links
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const curr = Array.isArray(customOverrides.headerMenu) ? customOverrides.headerMenu : [];
                        setCustomOverrides({
                          ...customOverrides,
                          headerMenu: [...curr, { label: "New Link", href: "/shop" }],
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold"
                    >
                      + Add Header Link
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(Array.isArray(customOverrides.headerMenu) ? customOverrides.headerMenu : []).map((item: any, idx: number) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={item.label || ""}
                          onChange={(e) => {
                            const next = [...(customOverrides.headerMenu || [])];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setCustomOverrides({ ...customOverrides, headerMenu: next });
                          }}
                          placeholder="Label"
                          className="col-span-5 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={item.href || ""}
                          onChange={(e) => {
                            const next = [...(customOverrides.headerMenu || [])];
                            next[idx] = { ...next[idx], href: e.target.value };
                            setCustomOverrides({ ...customOverrides, headerMenu: next });
                          }}
                          placeholder="/shop"
                          className="col-span-6 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = (customOverrides.headerMenu || []).filter((_: any, i: number) => i !== idx);
                            setCustomOverrides({ ...customOverrides, headerMenu: next });
                          }}
                          className="col-span-1 text-red-500 hover:text-red-700 text-xs font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      5. Footer Navigation Links
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const curr = Array.isArray(customOverrides.footerMenu) ? customOverrides.footerMenu : [];
                        setCustomOverrides({
                          ...customOverrides,
                          footerMenu: [...curr, { label: "Footer Link", href: "/shop" }],
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold"
                    >
                      + Add Footer Link
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(Array.isArray(customOverrides.footerMenu) ? customOverrides.footerMenu : []).map((item: any, idx: number) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={item.label || ""}
                          onChange={(e) => {
                            const next = [...(customOverrides.footerMenu || [])];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setCustomOverrides({ ...customOverrides, footerMenu: next });
                          }}
                          placeholder="Label"
                          className="col-span-5 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={item.href || ""}
                          onChange={(e) => {
                            const next = [...(customOverrides.footerMenu || [])];
                            next[idx] = { ...next[idx], href: e.target.value };
                            setCustomOverrides({ ...customOverrides, footerMenu: next });
                          }}
                          placeholder="/shop"
                          className="col-span-6 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = (customOverrides.footerMenu || []).filter((_: any, i: number) => i !== idx);
                            setCustomOverrides({ ...customOverrides, footerMenu: next });
                          }}
                          className="col-span-1 text-red-500 hover:text-red-700 text-xs font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PANE: LIVE INTERACTIVE PREVIEW CANVAS (7 COLS) */}
          <div className="lg:col-span-7 space-y-3">
            {/* Viewport Toolbar */}
            <div className="bg-white border border-slate-200 rounded-xl p-2.5 px-4 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-600">Simulated Canvas:</span>
                <span className="text-[11px] font-mono font-semibold text-[#2563EB]">
                  {viewportMode === "desktop" ? "Desktop (Full Width)" : viewportMode === "tablet" ? "Tablet (768px)" : "Mobile (390px)"}
                </span>
              </div>

              {/* Device Mode Switchers */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewportMode("desktop")}
                  className={`p-1.5 rounded-md transition-colors ${
                    viewportMode === "desktop" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                  title="Desktop View"
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode("tablet")}
                  className={`p-1.5 rounded-md transition-colors ${
                    viewportMode === "tablet" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                  title="Tablet View"
                >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode("mobile")}
                  className={`p-1.5 rounded-md transition-colors ${
                    viewportMode === "mobile" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                  title="Mobile View"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Canvas Container */}
            <div className="bg-slate-200/70 p-4 rounded-2xl flex justify-center overflow-x-auto min-h-[640px]">
              <div
                className={`avro-preview-canvas relative bg-white rounded-xl shadow-xl overflow-hidden border border-slate-300 transition-all duration-300 flex flex-col ${previewWidthClass}`}
                style={{
                  fontFamily: themeConfig.fontFamily,
                  backgroundColor: customOverrides.backgroundColor,
                  color: customOverrides.textColor,
                  ["--store-font-family" as any]: themeConfig.fontFamily,
                }}
              >
                {/* Simulated Browser Bar */}
                <div className="bg-slate-900 px-3 py-2 flex items-center justify-between text-slate-400 text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <span className="font-mono text-slate-300 bg-slate-800 px-3 py-0.5 rounded-md">
                    https://aithrithi.in
                  </span>
                  <div className="w-8" />
                </div>

                {/* 1. Preview Announcement Bar */}
                {themeConfig.showAnnouncementBar && (
                  <div
                    className="py-1 px-4 text-center text-[10px] font-semibold"
                    style={{
                      backgroundColor: customOverrides.announcementBg || "#58111A",
                      color: customOverrides.announcementTextColor || "#FFFFFF",
                    }}
                  >
                    {themeConfig.announcementBarText || "⚡ Free Shipping on orders over ₹999"}
                  </div>
                )}

                {/* 2. Preview Header / Nav (Dual-Row Centered Header Synced to StoreNav) */}
                <div
                  className="border-b"
                  style={{
                    backgroundColor: customOverrides.headerBg || customOverrides.cardBg || "#FFFFFF",
                    borderColor: "rgba(0,0,0,0.06)",
                  }}
                >
                  {/* Top Row */}
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    {viewportMode === "mobile" ? (
                      <div className="w-7 h-7 flex items-center justify-center text-slate-700 font-bold text-sm">☰</div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase tracking-wider font-medium">
                        <Search className="w-3.5 h-3.5" />
                        <span>Search Catalog</span>
                      </div>
                    )}

                    <div className="text-center flex flex-col items-center">
                      {themeConfig.logoUrl ? (
                        <img
                          src={themeConfig.logoUrl}
                          alt={themeConfig.brandName || "Aithrithi"}
                          className="h-8 w-auto object-contain"
                        />
                      ) : (
                        <span className="font-extrabold text-sm sm:text-base tracking-tight" style={{ color: customOverrides.textColor }}>
                          {themeConfig.brandName || "Aithrithi.in"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-slate-700">
                      <Heart className="w-3.5 h-3.5" />
                      <div className="relative">
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span
                          className="absolute -top-1 -right-1.5 w-3 h-3 text-white rounded-full text-[7px] flex items-center justify-center font-bold"
                          style={{ backgroundColor: themeConfig.primaryColor || "#58111A" }}
                        >
                          2
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Second Row: Centered Navigation Menu (Hidden in mobile preview, synced to headerMenu) */}
                  {viewportMode !== "mobile" && (
                    <div
                      className="flex items-center justify-center gap-4 py-2 text-[9.5px] uppercase font-medium tracking-[0.12em] text-white"
                      style={{ backgroundColor: themeConfig.primaryColor || "#58111A" }}
                    >
                      {(Array.isArray(customOverrides.headerMenu) && customOverrides.headerMenu.length > 0
                        ? customOverrides.headerMenu
                        : liveCatalog.headerMenu.length > 0
                        ? liveCatalog.headerMenu
                        : [
                            { label: "Home" },
                            { label: "Sarees" },
                            { label: "Kurtis" },
                            { label: "Aithrithi Lite" },
                            { label: "Kanjivaram" },
                            { label: "Collections" },
                          ]
                      )
                        .slice(0, 7)
                        .map((m: any, mi: number) => (
                          <span
                            key={mi}
                            style={mi === 0 ? { color: themeConfig.accentColor || "#DEB660" } : undefined}
                          >
                            {m.label}
                          </span>
                        ))}
                    </div>
                  )}
                </div>

                {/* 3. Preview Hero Section (Synced 1:1 with Live HeroBannerSlider Desktop/Mobile, PNG Title & No Micro-Badge) */}
                {(() => {
                  const slidesList = Array.isArray(customOverrides.heroSlides) ? customOverrides.heroSlides : [];
                  const firstSlide = slidesList.length > 0 ? slidesList[0] : null;
                  const heroSrc =
                    viewportMode === "mobile"
                      ? firstSlide?.mobileImageUrl ||
                        customOverrides.heroMobileImageUrl ||
                        firstSlide?.mediaUrl ||
                        themeConfig.bannerImageUrl ||
                        activeThemeObj.hero.imageUrl
                      : firstSlide?.mediaUrl || themeConfig.bannerImageUrl || activeThemeObj.hero.imageUrl;
                  const titlePng = firstSlide?.titleImageUrl || customOverrides.heroTitleImageUrl || "";
                  const pos = firstSlide?.titlePosition || customOverrides.heroTitlePosition || "center";
                  const isHidden =
                    firstSlide?.showTitle === false ||
                    customOverrides.showHeroTitle === false ||
                    pos === "hidden" ||
                    pos === "none";
                  const dCfg = normalizeHeroViewportConfig(
                    firstSlide?.desktopTitleConfig || customOverrides.heroTitleDesktop,
                    { ...DEFAULT_DESKTOP_HERO_TITLE_CONFIG, align: pos }
                  );
                  const mCfg = normalizeHeroViewportConfig(
                    firstSlide?.mobileTitleConfig || customOverrides.heroTitleMobile,
                    { ...DEFAULT_MOBILE_HERO_TITLE_CONFIG, align: pos }
                  );
                  const activeHeroCfg = viewportMode === "mobile" ? mCfg : dCfg;
                  const shadowOn =
                    firstSlide?.titleShadow !== undefined
                      ? firstSlide.titleShadow
                      : customOverrides.heroTitleShadow !== false;
                  const rawHeadline = (firstSlide?.title || themeConfig.bannerHeadline || "").trim();
                  const rawSubheadline = (firstSlide?.subtitle || themeConfig.bannerSubheadline || "").trim();

                  const posContainerClass =
                    pos === "top"
                      ? "items-start justify-center pt-5 text-center"
                      : pos === "bottom"
                      ? "items-end justify-center pb-14 text-center"
                      : pos === "left"
                      ? "items-center justify-start text-left"
                      : pos === "right"
                      ? "items-center justify-end text-right"
                      : "items-center justify-center text-center";

                  return (
                    <div
                      className={`relative overflow-hidden flex select-none ${
                        viewportMode === "mobile" ? "aspect-[3/4] min-h-[340px]" : "min-h-[260px] sm:min-h-[340px]"
                      }`}
                      style={{
                        backgroundColor: customOverrides.cardBg || "#FAF7F5",
                        borderColor: "rgba(0,0,0,0.06)",
                      }}
                    >
                      <img
                        src={heroSrc}
                        alt="Hero Preview"
                        style={{ objectPosition: bgFocusToCssPosition(activeHeroCfg.bgFocus) }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div
                        className={`absolute inset-0 pointer-events-none ${
                          titlePng || (!isHidden && (rawHeadline || rawSubheadline))
                            ? "bg-gradient-to-t from-black/40 via-black/10 to-black/5"
                            : "bg-gradient-to-t from-black/20 via-transparent to-transparent"
                        }`}
                      />

                      {/* PNG Title Overlay */}
                      {titlePng && (
                        <div className="absolute inset-x-4 sm:inset-x-8 top-4 bottom-16 z-20 pointer-events-none">
                          <div style={getHeroTitlePreviewStyle(activeHeroCfg)}>
                            <img
                              src={titlePng}
                              alt="PNG Hero Title"
                              className={`block w-full h-auto max-h-full object-contain ${
                                shadowOn ? "drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]" : ""
                              }`}
                            />
                          </div>
                        </div>
                      )}

                      {/* Fallback Text Title (No Hero Micro-Badge) */}
                      {!isHidden && !titlePng && (rawHeadline || rawSubheadline) && (
                        <div className={`relative z-20 w-full p-6 sm:p-10 flex ${posContainerClass}`}>
                          <div className="max-w-lg space-y-2 text-white">
                            {rawHeadline && (
                              <h2 className="text-xl sm:text-3xl font-sans font-medium leading-tight tracking-tight text-white drop-shadow-md">
                                {rawHeadline}
                              </h2>
                            )}
                            {rawSubheadline && (
                              <p className="text-[10px] sm:text-[11px] text-slate-100 line-clamp-2 leading-relaxed font-sans drop-shadow-xs">
                                {rawSubheadline}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Bottom-Anchored CTA Button */}
                      <div className="absolute bottom-6 inset-x-0 flex justify-center z-30 px-4">
                        <button
                          type="button"
                          className="px-6 py-2 font-bold text-[10px] sm:text-[11px] uppercase tracking-[0.18em] bg-white text-black shadow-lg"
                          style={{
                            borderRadius: customOverrides.buttonRadius === "rounded-full" ? "9999px" : "0px",
                          }}
                        >
                          {firstSlide?.ctaText || customOverrides.ctaPrimary || "SHOP NOW"}
                        </button>
                      </div>

                      {/* Bottom Pagination Dots Preview (Multi-slide, No side arrows) */}
                      {slidesList.length > 1 && (
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
                          {slidesList.map((_: any, di: number) => (
                            <span
                              key={di}
                              className={`h-1 ${di === 0 ? "w-5 bg-[#DEB660]" : "w-1.5 bg-white/60"}`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* 3.2 Preview Quick Category Chips */}
                {customOverrides.homepageSections?.showQuickChips !== false && (
                  <div
                    className="px-3 py-2.5 border-b border-[#F0F0F0] flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                    style={{ backgroundColor: customOverrides.cardBg || "#FFFFFF" }}
                  >
                    {(liveCatalog.categories.length > 0
                      ? liveCatalog.categories.slice(0, 6).map((c: any) => c.name)
                      : ["Sarees", "Kurtis", "Aithrithi Lite", "Kanjivaram", "New Arrivals"]
                    ).map((chip: string, ci: number) => (
                      <span
                        key={ci}
                        className="px-2.5 py-1 text-[8.5px] font-medium uppercase tracking-wider border border-[#E5E5E5] bg-white whitespace-nowrap shrink-0"
                        style={{
                          borderRadius: customOverrides.buttonRadius === "rounded-full" ? "9999px" : "0px",
                          color: customOverrides.textColor || "#222222",
                        }}
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}

                {/* 3.5 Preview Product Categories (Live DB Categories Two-Way Synced) */}
                {customOverrides.homepageSections?.showCategoriesSection !== false && (
                  <div className="p-4 sm:p-5 border-b border-[#F0F0F0]" style={{ backgroundColor: customOverrides.cardBg || "#FFFFFF" }}>
                    <h4 className="text-xs font-serif font-bold text-center tracking-tight" style={{ color: customOverrides.textColor || "#222222" }}>
                      {customOverrides.homepageSections?.categoriesTitle || "Product Categories"}
                    </h4>
                    {customOverrides.homepageSections?.categoriesSubtitle && (
                      <p className="text-[9px] text-center mt-0.5 line-clamp-1" style={{ color: customOverrides.textMuted || "#878787" }}>
                        {customOverrides.homepageSections.categoriesSubtitle}
                      </p>
                    )}
                    <div className={`grid ${viewportMode === "mobile" ? "grid-cols-3" : "grid-cols-5"} gap-2 mt-3`}>
                      {(liveCatalog.categories.length > 0
                        ? liveCatalog.categories.slice(0, 5).map((c: any) => ({
                            name: c.name,
                            img: c.image || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80",
                          }))
                        : [
                            { name: "Sarees", img: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80" },
                            { name: "Kurtis", img: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80" },
                            { name: "Aithrithi Lite", img: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=400&q=80" },
                            { name: "Kanjivaram", img: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=400&q=80" },
                            { name: "Festive Couture", img: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=400&q=80" },
                          ]
                      ).map((cat: any, ci: number) => (
                        <div key={ci} className="flex flex-col items-center">
                          <div className="w-full aspect-square border border-[#DCDCDC] rounded-xl p-1 bg-white shadow-2xs overflow-hidden">
                            <img src={cat.img} alt={cat.name} className="w-full h-full object-cover rounded-lg" />
                          </div>
                          <span className="text-[9px] font-sans font-medium mt-1 text-center truncate w-full" style={{ color: customOverrides.textColor || "#222222" }}>
                            {cat.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. Preview Trust Badges */}
                {customOverrides.showTrustBadges !== false && (customOverrides.trustBadges || []).length > 0 && (
                  <div
                    className={`p-3.5 sm:p-4 grid grid-cols-2 ${(customOverrides.trustBadges || []).length === 3 ? "sm:grid-cols-3" : (customOverrides.trustBadges || []).length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-4"} gap-3 bg-slate-50/70 border-b border-black/5`}
                  >
                    {(customOverrides.trustBadges || []).map((tb: any, i: number) => (
                      <div key={i} className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{
                            backgroundColor: "rgba(222, 182, 96, 0.15)",
                            color: "#DEB660",
                          }}
                        >
                          {tb.icon === "truck" ? (
                            <Truck className="w-3.5 h-3.5" />
                          ) : tb.icon === "shield" ? (
                            <Shield className="w-3.5 h-3.5" />
                          ) : tb.icon === "award" ? (
                            <Award className="w-3.5 h-3.5" />
                          ) : tb.icon === "refresh" ? (
                            <RotateCcw className="w-3.5 h-3.5" />
                          ) : tb.icon === "heart" ? (
                            <Heart className="w-3.5 h-3.5" />
                          ) : tb.icon === "sparkles" ? (
                            <Sparkles className="w-3.5 h-3.5" />
                          ) : tb.icon === "lock" ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="text-[10px] min-w-0">
                          <strong className="block font-bold truncate">{tb.title}</strong>
                          <span className="text-slate-400 block truncate text-[9px]">{tb.subtitle}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4.5 Preview Mid-Page Promo Ads (Live Synced) */}
                {customOverrides.homepageSections?.showPromoAds !== false && liveCatalog.promoAds.length > 0 && (
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3" style={{ backgroundColor: customOverrides.cardBg || "#FFFFFF" }}>
                    {liveCatalog.promoAds.slice(0, 2).map((ad: any, ai: number) => (
                      <div key={ad.id || ai} className="relative h-24 overflow-hidden bg-slate-900">
                        <img src={ad.imageUrl} alt={ad.title || "Promo"} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-2.5">
                          <span className="text-[10px] font-bold text-white uppercase tracking-wider truncate">{ad.title || "Special Collection"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 5. Preview Product Cards (Live DB Products Two-Way Synced) */}
                {customOverrides.homepageSections?.showFeaturedSection !== false && (
                  <div className="p-4 sm:p-5 space-y-3" style={{ backgroundColor: customOverrides.backgroundColor || "#FAF7F5" }}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-xs font-serif font-bold tracking-tight" style={{ color: customOverrides.textColor || "#222222" }}>
                          {customOverrides.homepageSections?.featuredTitle || "New Arrivals"}
                        </h4>
                        {customOverrides.homepageSections?.featuredSubtitle && (
                          <p className="text-[9px] truncate" style={{ color: customOverrides.textMuted || "#878787" }}>
                            {customOverrides.homepageSections.featuredSubtitle}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider shrink-0" style={{ color: themeConfig.accentColor || "#DEB660" }}>
                        {customOverrides.homepageSections?.featuredCtaText || "View More"}
                      </span>
                    </div>

                    <div className={`grid ${viewportMode === "mobile" ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"} gap-3`}>
                      {(liveCatalog.products.length > 0
                        ? liveCatalog.products.slice(0, 4).map((p: any) => ({
                            title: p.title,
                            price: `₹${Number(p.salePrice || p.regularPrice || 0).toLocaleString("en-IN")}`,
                            badge: p.stockQuantity <= 0 ? "SOLD OUT" : p.salePrice && p.regularPrice && p.salePrice < p.regularPrice ? "SALE" : "NEW",
                            badgeBg: p.stockQuantity <= 0 ? "#D9383A" : themeConfig.accentColor || "#DEB660",
                            img: p.images?.[0]?.url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80",
                          }))
                        : [
                            { title: "Crimson Tussar Silk Saree", price: "Rs. 8,450.00", badge: "SOLD OUT", badgeBg: "#D9383A", img: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80" },
                            { title: "Mustard Embroidered Anarkali", price: "Rs. 5,200.00", badge: "15% OFF", badgeBg: "#DEB660", img: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80" },
                            { title: "Aithrithi Lite Mulmul Saree", price: "Rs. 3,450.00", badge: "POPULAR", badgeBg: "#222222", img: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=400&q=80" },
                            { title: "Gold Kanjivaram Bridal Saree", price: "Rs. 18,900.00", badge: "NEW", badgeBg: "#DEB660", img: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=400&q=80" },
                          ]
                      ).map((p: any, i: number) => (
                        <div
                          key={i}
                          className="rounded-none border border-[#EDEDED] p-2 flex flex-col justify-between shadow-2xs"
                          style={{ backgroundColor: customOverrides.cardBg || "#FFFFFF" }}
                        >
                          <div className="aspect-[2/3] rounded-none overflow-hidden bg-slate-100 mb-2 relative">
                            <img src={p.img} alt={p.title} className="w-full h-full object-cover" />
                            <span
                              className="absolute top-1.5 left-1.5 px-1.5 py-0.2 rounded-none text-[8px] font-sans font-bold uppercase tracking-wider text-white"
                              style={{ backgroundColor: p.badgeBg }}
                            >
                              {p.badge}
                            </span>
                          </div>
                          <p className="text-[10px] font-sans font-medium uppercase tracking-[0.03em] truncate leading-tight" style={{ color: customOverrides.textColor || "#222222" }}>{p.title}</p>
                          <div className="flex items-center justify-between mt-1 pt-1 border-t border-[#F0F0F0]">
                            <span className="text-[10px] font-semibold font-sans" style={{ color: customOverrides.textColor || "#222222" }}>{p.price}</span>
                            <span className="text-[8px] uppercase font-bold" style={{ color: themeConfig.accentColor || "#DEB660" }}>View</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5.5 Preview Mid-Page Editorial Banner */}
                {customOverrides.editorialBanner?.show !== false && (
                  <div className="px-4 py-3" style={{ backgroundColor: customOverrides.cardBg || "#FFFFFF" }}>
                    <div className="relative h-28 overflow-hidden flex items-center px-5 text-white">
                      <img
                        src={customOverrides.editorialBanner?.imageUrl || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80"}
                        alt="Editorial"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/55" />
                      <div className="relative z-10 flex items-center justify-between w-full gap-3">
                        <div className="min-w-0">
                          <span className="text-[8px] uppercase tracking-widest text-[#DEB660] font-bold block truncate">
                            {customOverrides.editorialBanner?.badge || "Aithrithi Lite · Couture Atelier"}
                          </span>
                          <h5 className="text-sm font-serif font-bold truncate">
                            {customOverrides.editorialBanner?.title || "Style Within Reach"}
                          </h5>
                          {customOverrides.editorialBanner?.subtitle && (
                            <p className="text-[9px] text-white/80 truncate">{customOverrides.editorialBanner.subtitle}</p>
                          )}
                        </div>
                        <span className="px-3 py-1 bg-white text-[#222222] text-[9px] font-bold uppercase tracking-wider shrink-0">
                          {customOverrides.editorialBanner?.ctaText || "Shop Collection"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5.6 Preview Best Sellers Row */}
                {customOverrides.homepageSections?.showBestSellersSection !== false && liveCatalog.products.length > 0 && (
                  <div className="px-4 py-3 border-t border-black/5 space-y-2" style={{ backgroundColor: customOverrides.backgroundColor || "#FAF7F5" }}>
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-serif font-bold" style={{ color: customOverrides.textColor || "#222222" }}>
                          {customOverrides.homepageSections?.bestSellersTitle || "Best Sellers"}
                        </h4>
                        {customOverrides.homepageSections?.bestSellersSubtitle && (
                          <p className="text-[9px] truncate" style={{ color: customOverrides.textMuted || "#878787" }}>
                            {customOverrides.homepageSections.bestSellersSubtitle}
                          </p>
                        )}
                      </div>
                      <span className="text-[9px] font-bold uppercase" style={{ color: themeConfig.accentColor || "#DEB660" }}>Explore</span>
                    </div>
                    <div className={`grid ${viewportMode === "mobile" ? "grid-cols-2" : "grid-cols-4"} gap-2`}>
                      {liveCatalog.products.slice(0, 4).map((p: any, i: number) => (
                        <div key={p.id || i} className="p-1.5 border border-[#EDEDED]" style={{ backgroundColor: customOverrides.cardBg || "#FFFFFF" }}>
                          <div className="aspect-[2/3] bg-slate-100 overflow-hidden mb-1">
                            <img src={p.images?.[0]?.url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80"} alt={p.title} className="w-full h-full object-cover" />
                          </div>
                          <p className="text-[9px] font-medium truncate" style={{ color: customOverrides.textColor || "#222222" }}>{p.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5.7 Preview Instagram Lookbook */}
                {customOverrides.showInstagramSection !== false && Array.isArray(customOverrides.instagramPosts) && customOverrides.instagramPosts.length > 0 && (
                  <div className="p-4 border-t border-black/5 space-y-2" style={{ backgroundColor: customOverrides.cardBg || "#FFFFFF" }}>
                    <div className="text-center">
                      <h4 className="text-xs font-serif font-bold" style={{ color: customOverrides.textColor || "#222222" }}>
                        {customOverrides.instagramTitle || "Atelier on Instagram"}
                      </h4>
                      {customOverrides.instagramSubtitle && (
                        <p className="text-[9px]" style={{ color: customOverrides.textMuted || "#878787" }}>{customOverrides.instagramSubtitle}</p>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {customOverrides.instagramPosts.slice(0, 4).map((post: any, idx: number) => (
                        <div key={post.id || idx} className="aspect-square overflow-hidden bg-slate-100">
                          <img src={post.imageUrl} alt={post.category || "Lookbook"} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5.8 Preview Bottom Atelier Callout Banner */}
                {customOverrides.calloutBanner?.show !== false && (
                  <div
                    className="p-4 text-center text-white space-y-1.5"
                    style={{ backgroundColor: customOverrides.calloutBanner?.bgColor || themeConfig.primaryColor || "#58111A" }}
                  >
                    <span className="text-[8px] uppercase tracking-widest text-[#DEB660] font-bold block">
                      {customOverrides.calloutBanner?.badge || "Devika's Atelier · Handcrafted Elegance"}
                    </span>
                    <h5 className="text-sm font-serif font-bold">
                      {customOverrides.calloutBanner?.title || "Woven with Devotion, Styled for Royalty"}
                    </h5>
                    {customOverrides.calloutBanner?.subtitle && (
                      <p className="text-[9px] text-white/80 max-w-md mx-auto line-clamp-2">{customOverrides.calloutBanner.subtitle}</p>
                    )}
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <span className="px-2.5 py-1 bg-white text-[#222222] text-[8.5px] font-bold uppercase tracking-wider">
                        {customOverrides.calloutBanner?.ctaPrimaryText || "Explore Sarees & Kurtis"}
                      </span>
                      <span className="px-2.5 py-1 border border-white/40 text-white text-[8.5px] font-bold uppercase tracking-wider">
                        {customOverrides.calloutBanner?.ctaSecondaryText || "Track My Order"}
                      </span>
                    </div>
                  </div>
                )}

                {/* 6. Preview Footer (Synced 1:1 with StoreFooter) */}
                <div
                  className="border-t border-[#E5E5E5] text-[10px] mt-auto"
                  style={{
                    backgroundColor: customOverrides.cardBg || "#FFFFFF",
                    color: customOverrides.textColor || "#222222",
                  }}
                >
                  <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
                    <div>
                      {customOverrides.footerLogoUrl || themeConfig.logoUrl ? (
                        <img
                          src={customOverrides.footerLogoUrl || themeConfig.logoUrl}
                          alt={themeConfig.brandName || "Aithrithi"}
                          className="h-7 w-auto object-contain mb-1"
                        />
                      ) : (
                        <strong className="block text-[10px] uppercase font-bold tracking-wider mb-1">{themeConfig.brandName || "Aithrithi"}</strong>
                      )}
                      <p className="text-[9px] text-slate-500 truncate">{customOverrides.supportEmail || themeConfig.supportEmail || "info@aithrithi.in"}</p>
                      <p className="text-[9px] text-slate-500 truncate">{customOverrides.whatsappNumber || themeConfig.supportPhone || "+91 94965 90984"}</p>
                    </div>
                    <div>
                      <strong className="block text-[10px] uppercase font-bold tracking-wider mb-1">Collections</strong>
                      <p className="text-[9px] text-slate-500">
                        {liveCatalog.categories.length > 0
                          ? liveCatalog.categories.slice(0, 3).map((c: any) => c.name).join(" · ")
                          : "Sarees · Kurtis · Aithrithi Lite"}
                      </p>
                    </div>
                    <div>
                      <strong className="block text-[10px] uppercase font-bold tracking-wider mb-1">Quick Links</strong>
                      <p className="text-[9px] text-slate-500">
                        {(Array.isArray(customOverrides.footerMenu) && customOverrides.footerMenu.length > 0
                          ? customOverrides.footerMenu
                          : liveCatalog.footerMenu
                        )
                          .slice(0, 3)
                          .map((m: any) => m.label)
                          .join(" · ") || "About · Track Order · Contact"}
                      </p>
                    </div>
                    <div>
                      <strong className="block text-[10px] uppercase font-bold tracking-wider mb-1">Customer Service</strong>
                      <p className="text-[9px] text-slate-500">Shipping · Returns · Privacy Policy</p>
                    </div>
                  </div>
                  {/* Footer Bottom Bar */}
                  <div
                    className="text-white py-2 px-3 text-center text-[9px] font-sans flex items-center justify-between"
                    style={{ backgroundColor: customOverrides.footerBg || "#222222" }}
                  >
                    <span>{themeConfig.footerText?.trim() || `Copyright © 2026 ${themeConfig.brandName || "Aithrithi"}. All rights reserved.`}</span>
                    <span className="opacity-90 text-[#DEB660] font-semibold">Powered by AVRO CART</span>
                  </div>
                </div>

                {/* 7. Preview Floating WhatsApp Concierge */}
                {customOverrides.showWhatsAppButton !== false && (
                  <div
                    className={`absolute bottom-10 ${
                      customOverrides.whatsappPosition === "bottom-left" ? "left-3" : "right-3"
                    } z-30 flex items-center gap-1.5 bg-[#25D366] text-white px-2.5 py-1.5 rounded-full shadow-lg text-[9px] font-bold`}
                  >
                    <MessageCircle className="w-3 h-3 fill-white" />
                    <span>{customOverrides.whatsappTooltip || "WhatsApp"}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM THEMES GALLERY (GROW & PLUS) */}
      {activeTab === "CUSTOM" && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#0A192F] via-[#112240] to-[#1E293B] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  Bespoke Theme Studio
                </span>
                <span className="text-xs text-slate-400">· Grow & Plus Unlocked</span>
              </div>
              <h2 className="text-xl font-black text-white tracking-tight">Custom Branded Themes</h2>
              <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                Design, save, and activate custom storefront themes with your own tailored colors, fonts, shapes, and hero banners. Add as many themes as you want for seasonal drops, flash sales, or bespoke branding.
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleOpenCreateNewTheme()}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-md cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Custom Theme</span>
            </button>
          </div>

          {/* Grid of Saved Custom Themes */}
          {customThemes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {customThemes.map((th) => {
                const isActive =
                  themeConfig?.activeTheme === th.code ||
                  themeConfig?.activeTheme === th.id;
                const isActivating = activatingCode === th.code;

                return (
                  <div
                    key={th.id}
                    className={`rounded-2xl bg-white border overflow-hidden shadow-xs transition-all relative flex flex-col justify-between ${
                      isActive
                        ? "border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-md"
                        : "border-slate-200 hover:border-slate-300 hover:shadow-md"
                    }`}
                  >
                    <div>
                      {/* Thumbnail Header */}
                      <div className="h-44 bg-slate-100 overflow-hidden relative group">
                        <img
                          src={th.hero.imageUrl || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85"}
                          alt={th.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-600 text-white backdrop-blur-sm shadow-xs flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-300" />
                            Custom Theme
                          </span>
                          {isActive ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white flex items-center gap-1 shadow-sm">
                              <Check className="w-3 h-3" /> ACTIVE
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-black/60 text-slate-300">
                              {th.industry}
                            </span>
                          )}
                        </div>

                        <div className="absolute bottom-3 left-4 right-4 text-white">
                          <h4 className="font-extrabold text-base tracking-tight">{th.name}</h4>
                          <p className="text-[11px] text-slate-200 truncate">{th.tagline || th.hero.headline}</p>
                        </div>
                      </div>

                      {/* Details & Palette */}
                      <div className="p-4 space-y-3">
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {th.description}
                        </p>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500 font-semibold">Custom Palette:</span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                              style={{ backgroundColor: th.palette.primary }}
                              title={`Primary: ${th.palette.primary}`}
                            />
                            <span
                              className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                              style={{ backgroundColor: th.palette.accent }}
                              title={`Accent: ${th.palette.accent}`}
                            />
                            <span
                              className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                              style={{ backgroundColor: th.palette.background }}
                              title={`Backdrop: ${th.palette.background}`}
                            />
                            <span
                              className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                              style={{ backgroundColor: th.palette.cardBg }}
                              title={`Surface: ${th.palette.cardBg}`}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Typography:</span>
                          <span className="font-mono text-slate-700 font-bold truncate max-w-[140px]">
                            {th.typography.fontFamily.split(",")[0]}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="p-4 pt-0 space-y-2">
                      <div className="flex items-center gap-2">
                        {isActive ? (
                          <div className="flex-1 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold text-center border border-emerald-200 flex items-center justify-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Active on Storefront
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isActivating}
                            onClick={() => handleActivateCustomTheme(th)}
                            className="flex-1 py-2 rounded-xl bg-[#0A192F] hover:bg-[#1E293B] text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            {isActivating ? (
                              <span>Activating...</span>
                            ) : (
                              <>
                                <Zap className="w-3.5 h-3.5 text-amber-400" />
                                Activate Theme
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleEditCustomTheme(th)}
                          className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition cursor-pointer"
                          title="Edit Theme Details"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDuplicateCustomTheme(th)}
                          className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition cursor-pointer"
                          title="Duplicate Theme"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTheme(th.id)}
                          className="p-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 transition cursor-pointer"
                          title="Delete Theme"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Add Another Theme Card */}
              <div
                onClick={() => handleOpenCreateNewTheme()}
                className="rounded-2xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/20 transition-all p-8 flex flex-col items-center justify-center text-center cursor-pointer min-h-[300px] group"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all flex items-center justify-center shadow-xs mb-3">
                  <Plus className="w-6 h-6" />
                </div>
                <h4 className="font-extrabold text-sm text-slate-800 group-hover:text-blue-600 transition-colors">
                  Add Another Custom Theme
                </h4>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  Build and save another custom theme with unique branding, colors, and layout rules.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center max-w-2xl mx-auto shadow-xs space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-blue-50 text-[#2563EB] mx-auto flex items-center justify-center shadow-xs">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900">No Custom Themes Created Yet</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  With your <strong>Grow Plan</strong>, you have access to the AVRO Bespoke Theme Studio. Create custom themes from scratch or clone any of the 13 presets to customize and save your own theme collection.
                </p>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenCreateNewTheme()}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Your First Custom Theme</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("LIBRARY")}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>Browse 13 Presets to Fork</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PRESET THEME ARCHETYPES LIBRARY */}
      {activeTab === "LIBRARY" && (
        <div className="space-y-6">
          {/* Basic Plan Theme Limitation Alert */}
          {permissions && permissions.plan === "BASIC" && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-xs">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Basic Plan Theme Limitation:</strong> Your plan includes 2 preset themes (AVRO Signature & Fashion Noir). Upgrade to <strong>Grow</strong> or <strong>Plus</strong> to unlock all 13 specialized archetypes and custom visual styling.
                </span>
              </div>
              <button
                onClick={() => setUpgradeModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 transition flex items-center gap-1.5 shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-white" />
                Upgrade Plan
              </button>
            </div>
          )}

          {/* Active Preset Notification */}
          <div className="bg-gradient-to-r from-[#0A192F] to-[#1E293B] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-800 flex-shrink-0 border border-white/10">
                <img
                  src={activeThemeObj.hero.imageUrl}
                  alt={activeThemeObj.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-blue-500/30 text-blue-300 border border-blue-400/30">
                    CURRENT THEME
                  </span>
                  <span className="text-xs text-slate-400">{activeThemeObj.industry}</span>
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">{activeThemeObj.name} Theme</h2>
                <p className="text-xs text-slate-300">{activeThemeObj.tagline}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {permissions?.plan !== "BASIC" && (
                <button
                  type="button"
                  onClick={() => handleOpenCreateNewTheme(activeThemeObj.code)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center gap-1.5 border border-white/20 shadow-xs cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Fork Active Theme</span>
                </button>
              )}
              <button
                onClick={() => setActiveTab("EDITOR")}
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                Customize in Visual Editor
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {categories.map((c) => {
              const active = selectedFilter === c.key;
              return (
                <button
                  key={c.key}
                  onClick={() => setSelectedFilter(c.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? "bg-[#0A192F] text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          {/* 13 Themes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredThemes.map((th) => {
              const isActive =
                themeConfig?.activeTheme === th.code ||
                themeConfig?.activeTheme === th.id ||
                (themeConfig?.activeTheme === "TALIM_DEFAULT" && th.code === "AVRO_SIGNATURE");
              const isActivating = activatingCode === th.code;
              const isThemeLocked = Boolean(
                permissions?.plan === "BASIC" && !BASIC_ALLOWED_THEMES.includes(th.code)
              );

              return (
                <div
                  key={th.id}
                  className={`rounded-2xl bg-white border overflow-hidden shadow-xs transition-all relative flex flex-col justify-between ${
                    isActive
                      ? "border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-md"
                      : isThemeLocked
                      ? "border-amber-200/80 bg-slate-50/40"
                      : "border-slate-200 hover:border-slate-300 hover:shadow-md"
                  }`}
                >
                  <div>
                    <div className="h-44 bg-slate-100 overflow-hidden relative group">
                      <img
                        src={th.hero.imageUrl}
                        alt={th.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-black/70 text-white backdrop-blur-sm">
                          {th.industry}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {!th.isIncludedInFree && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-[#58111A] to-[#8C1D2B] text-[#DEB660] border border-[#DEB660]/50 shadow-sm uppercase tracking-wider">
                              AVRO PRO
                            </span>
                          )}
                          {isActive ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#2563EB] text-white flex items-center gap-1 shadow-sm">
                              <Check className="w-3 h-3" /> ACTIVE
                            </span>
                          ) : isThemeLocked ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/90 text-white flex items-center gap-1 shadow-sm">
                              <Lock className="w-3 h-3" /> GROW / PLUS
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <h4 className="font-extrabold text-base tracking-tight">{th.name}</h4>
                        <p className="text-[11px] text-slate-200 truncate">{th.tagline}</p>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {th.description}
                      </p>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-semibold">Palette:</span>
                        <div className="flex items-center gap-1">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: th.palette.primary }}
                            title="Primary"
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: th.palette.accent }}
                            title="Accent"
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: th.palette.cardBg }}
                            title="Surface"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-0 flex gap-2">
                    {isActive ? (
                      <div className="w-full py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold text-center border border-emerald-200 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Active Preset
                      </div>
                    ) : isThemeLocked ? (
                      <button
                        type="button"
                        onClick={() => setUpgradeModalOpen(true)}
                        className="w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        Unlock with Grow / Plus
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 w-full">
                        <button
                          type="button"
                          disabled={isActivating}
                          onClick={() => handleApplyPreset(th)}
                          className="flex-1 py-2 rounded-xl bg-[#0A192F] hover:bg-[#1E293B] text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          {isActivating ? (
                            <span>Activating...</span>
                          ) : (
                            <>
                              <Zap className="w-3.5 h-3.5 text-amber-400" />
                              Apply Preset
                            </>
                          )}
                        </button>
                        {permissions?.plan !== "BASIC" && (
                          <button
                            type="button"
                            onClick={() => handleOpenCreateNewTheme(th.code)}
                            className="py-2 px-3 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1 shadow-2xs cursor-pointer shrink-0"
                            title="Fork into a new custom theme"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            <span>Fork</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: CUSTOM THEME BUILDER & DESIGNER */}
      {customModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                    {editingThemeId ? "Edit Custom Theme" : "Create Custom Branded Theme"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure tailored palettes, typography, button radii, and hero branding for your store.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-200/70 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Body (Split Form & Live Preview) */}
            <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form Controls (7 cols) */}
              <div className="lg:col-span-7 space-y-6 text-xs">
                {/* 1. Identity & Base Clone */}
                <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
                  <span className="font-extrabold text-slate-800 text-xs block">1. Theme Identity & Quick-Start</span>
                  
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Theme Name *</label>
                    <input
                      type="text"
                      required
                      value={ctName}
                      onChange={(e) => setCtName(e.target.value)}
                      placeholder="Theme brand name"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Industry Archetype</label>
                      <select
                        value={ctIndustry}
                        onChange={(e) => setCtIndustry(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        {categories.filter((c) => c.key !== "ALL").map((c) => (
                          <option key={c.key} value={c.key}>{c.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Clone Base Preset (Optional)</label>
                      <select
                        value={ctBasePreset}
                        onChange={(e) => {
                          const chosenCode = e.target.value;
                          setCtBasePreset(chosenCode);
                          const base = AVRO_THEMES.find((t) => t.code === chosenCode);
                          if (base) {
                            setCtPrimary(base.palette.primary);
                            setCtAccent(base.palette.accent);
                            setCtBackground(base.palette.background);
                            setCtCardBg(base.palette.cardBg);
                            setCtText(base.palette.text);
                            setCtTextMuted(base.palette.textMuted);
                            setCtBorder(base.palette.border);
                            setCtHeaderBg(base.palette.headerBg || "#FFFFFF");
                            setCtFooterBg(base.palette.footerBg || "#0A192F");
                            setCtFontFamily(base.typography.fontFamily);
                            setCtHeadingClass(base.typography.headingClass);
                            setCtButtonRadius(base.typography.buttonRadius);
                            setCtBadgeRadius(base.typography.badgeRadius);
                            setCtHeroHeadline(base.hero.headline);
                            setCtHeroHighlight(base.hero.headlineHighlight || "");
                            setCtHeroSubheadline(base.hero.subheadline);
                            setCtHeroBadge(base.hero.badge);
                            setCtHeroCtaPrimary(base.hero.ctaPrimary);
                            setCtHeroImageUrl(base.hero.imageUrl);
                            setCtAnnouncementText(base.announcementBar.text);
                            setCtAnnouncementBg(base.announcementBar.bg);
                            setCtAnnouncementTextColor(base.announcementBar.textColor);
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        {AVRO_THEMES.map((th) => (
                          <option key={th.code} value={th.code}>{th.name} ({th.industry})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Theme Tagline</label>
                    <input
                      type="text"
                      value={ctTagline}
                      onChange={(e) => setCtTagline(e.target.value)}
                      placeholder="Theme tagline / brief description"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* 2. Color Palette */}
                <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
                  <span className="font-extrabold text-slate-800 text-xs block">2. Custom Brand Palette</span>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[11px]">Primary Brand</label>
                      <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg p-1 bg-white">
                        <input
                          type="color"
                          value={ctPrimary}
                          onChange={(e) => setCtPrimary(e.target.value)}
                          className="w-6 h-6 rounded border-none cursor-pointer p-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={ctPrimary}
                          onChange={(e) => setCtPrimary(e.target.value)}
                          className="w-full text-[11px] font-mono outline-none uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[11px]">Accent / Action</label>
                      <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg p-1 bg-white">
                        <input
                          type="color"
                          value={ctAccent}
                          onChange={(e) => setCtAccent(e.target.value)}
                          className="w-6 h-6 rounded border-none cursor-pointer p-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={ctAccent}
                          onChange={(e) => setCtAccent(e.target.value)}
                          className="w-full text-[11px] font-mono outline-none uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[11px]">Store Backdrop</label>
                      <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg p-1 bg-white">
                        <input
                          type="color"
                          value={ctBackground}
                          onChange={(e) => setCtBackground(e.target.value)}
                          className="w-6 h-6 rounded border-none cursor-pointer p-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={ctBackground}
                          onChange={(e) => setCtBackground(e.target.value)}
                          className="w-full text-[11px] font-mono outline-none uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[11px]">Card / Surface</label>
                      <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg p-1 bg-white">
                        <input
                          type="color"
                          value={ctCardBg}
                          onChange={(e) => setCtCardBg(e.target.value)}
                          className="w-6 h-6 rounded border-none cursor-pointer p-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={ctCardBg}
                          onChange={(e) => setCtCardBg(e.target.value)}
                          className="w-full text-[11px] font-mono outline-none uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[11px]">Text Color</label>
                      <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg p-1 bg-white">
                        <input
                          type="color"
                          value={ctText}
                          onChange={(e) => setCtText(e.target.value)}
                          className="w-6 h-6 rounded border-none cursor-pointer p-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={ctText}
                          onChange={(e) => setCtText(e.target.value)}
                          className="w-full text-[11px] font-mono outline-none uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[11px]">Header Bar</label>
                      <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg p-1 bg-white">
                        <input
                          type="color"
                          value={ctHeaderBg}
                          onChange={(e) => setCtHeaderBg(e.target.value)}
                          className="w-6 h-6 rounded border-none cursor-pointer p-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={ctHeaderBg}
                          onChange={(e) => setCtHeaderBg(e.target.value)}
                          className="w-full text-[11px] font-mono outline-none uppercase"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Typography & UI Geometry */}
                <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
                  <span className="font-extrabold text-slate-800 text-xs block">3. Typography & Corner Radii</span>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Primary Font Family</label>
                      <select
                        value={ctFontFamily}
                        onChange={(e) => setCtFontFamily(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium focus:outline-none"
                      >
                        {fontOptions.map((f) => (
                          <option key={f.value} value={f.value}>{f.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Button Corner Radius</label>
                      <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setCtButtonRadius("rounded-none")}
                          className={`py-1.5 px-2 text-center text-[10px] font-bold border transition ${
                            ctButtonRadius === "rounded-none"
                              ? "bg-blue-600 text-white border-blue-600"
                              : "bg-white text-slate-700 border-slate-300"
                          }`}
                        >
                          Sharp (0px)
                        </button>
                        <button
                          type="button"
                          onClick={() => setCtButtonRadius("rounded-xl")}
                          className={`py-1.5 px-2 rounded-xl text-center text-[10px] font-bold border transition ${
                            ctButtonRadius === "rounded-xl"
                              ? "bg-blue-600 text-white border-blue-600"
                              : "bg-white text-slate-700 border-slate-300"
                          }`}
                        >
                          Smooth
                        </button>
                        <button
                          type="button"
                          onClick={() => setCtButtonRadius("rounded-full")}
                          className={`py-1.5 px-2 rounded-full text-center text-[10px] font-bold border transition ${
                            ctButtonRadius === "rounded-full"
                              ? "bg-blue-600 text-white border-blue-600"
                              : "bg-white text-slate-700 border-slate-300"
                          }`}
                        >
                          Pill
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Hero Banner Defaults */}
                <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
                  <span className="font-extrabold text-slate-800 text-xs block">4. Homepage Hero Banner & Copy</span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Main Headline</label>
                      <input
                        type="text"
                        value={ctHeroHeadline}
                        onChange={(e) => setCtHeroHeadline(e.target.value)}
                        placeholder="Hero main headline"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Primary CTA Button</label>
                      <input
                        type="text"
                        value={ctHeroCtaPrimary}
                        onChange={(e) => setCtHeroCtaPrimary(e.target.value)}
                        placeholder="Button label"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Hero Image URL</label>
                    <input
                      type="text"
                      value={ctHeroImageUrl}
                      onChange={(e) => setCtHeroImageUrl(e.target.value)}
                      placeholder="Image URL"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-[11px]"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {heroImagePresets.map((img) => (
                        <button
                          key={img.label}
                          type="button"
                          onClick={() => setCtHeroImageUrl(img.url)}
                          className="px-2 py-0.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[10px] text-slate-600"
                        >
                          {img.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5. Announcement Bar */}
                <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-800 text-xs">5. Top Announcement Bar</span>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={ctShowAnnouncement}
                        onChange={(e) => setCtShowAnnouncement(e.target.checked)}
                        className="rounded"
                      />
                      <span>Enable Bar</span>
                    </label>
                  </div>

                  {ctShowAnnouncement && (
                    <div className="space-y-3">
                      <div>
                        <input
                          type="text"
                          value={ctAnnouncementText}
                          onChange={(e) => setCtAnnouncementText(e.target.value)}
                          placeholder="Announcement bar message"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-slate-600 mb-1 text-[11px]">Bar Background</label>
                          <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg p-1 bg-white">
                            <input
                              type="color"
                              value={ctAnnouncementBg}
                              onChange={(e) => setCtAnnouncementBg(e.target.value)}
                              className="w-5 h-5 rounded border-none cursor-pointer"
                            />
                            <input
                              type="text"
                              value={ctAnnouncementBg}
                              onChange={(e) => setCtAnnouncementBg(e.target.value)}
                              className="w-full text-[11px] font-mono outline-none uppercase"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-600 mb-1 text-[11px]">Bar Text Color</label>
                          <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg p-1 bg-white">
                            <input
                              type="color"
                              value={ctAnnouncementTextColor}
                              onChange={(e) => setCtAnnouncementTextColor(e.target.value)}
                              className="w-5 h-5 rounded border-none cursor-pointer"
                            />
                            <input
                              type="text"
                              value={ctAnnouncementTextColor}
                              onChange={(e) => setCtAnnouncementTextColor(e.target.value)}
                              className="w-full text-[11px] font-mono outline-none uppercase"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Live Mockup Preview (5 cols) */}
              <div className="lg:col-span-5 sticky top-0 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    Real-Time Storefront Mockup
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                    Live Preview
                  </span>
                </div>

                {/* Simulated Storefront Card */}
                <div
                  className="rounded-2xl border border-slate-200 overflow-hidden shadow-lg transition-all"
                  style={{
                    backgroundColor: ctBackground,
                    fontFamily: ctFontFamily,
                  }}
                >
                  {/* Mockup Announcement */}
                  {ctShowAnnouncement && (
                    <div
                      className="px-3 py-1.5 text-[9px] text-center font-bold truncate transition-colors"
                      style={{
                        backgroundColor: ctAnnouncementBg,
                        color: ctAnnouncementTextColor,
                      }}
                    >
                      {ctAnnouncementText}
                    </div>
                  )}

                  {/* Mockup Header */}
                  <div
                    className="px-3.5 py-2.5 border-b flex items-center justify-between transition-colors"
                    style={{
                      backgroundColor: ctHeaderBg,
                      borderColor: ctBorder,
                    }}
                  >
                    <span className="font-extrabold text-xs" style={{ color: ctText }}>
                      {ctName.trim() || "Brand Store"}
                    </span>
                    <div className="flex items-center gap-2 text-[10px]" style={{ color: ctTextMuted }}>
                      <span>Shop</span>
                      <span>Deals</span>
                      <ShoppingBag className="w-3.5 h-3.5" style={{ color: ctText }} />
                    </div>
                  </div>

                  {/* Mockup Hero */}
                  <div className="p-4 space-y-2.5 relative overflow-hidden">
                    <h4
                      className="text-base font-black leading-tight tracking-tight line-clamp-2"
                      style={{ color: ctText }}
                    >
                      {ctHeroHeadline.trim() || ctName.trim() || "Your Store Headline"}
                    </h4>

                    <p className="text-[10px] line-clamp-2 leading-relaxed" style={{ color: ctTextMuted }}>
                      {ctHeroSubheadline || "Discover handcrafted products and curated essentials."}
                    </p>

                    <div className="pt-1 flex items-center gap-2">
                      <button
                        type="button"
                        className={`px-3 py-1.5 text-[10px] font-bold text-white shadow-xs ${ctButtonRadius}`}
                        style={{ backgroundColor: ctPrimary }}
                      >
                        {ctHeroCtaPrimary || "Shop Collection"}
                      </button>
                      <button
                        type="button"
                        className={`px-3 py-1.5 text-[10px] font-bold border ${ctButtonRadius}`}
                        style={{
                          borderColor: ctBorder,
                          color: ctText,
                          backgroundColor: ctCardBg,
                        }}
                      >
                        Explore
                      </button>
                    </div>

                    {/* Hero Thumbnail */}
                    <div className="h-28 rounded-xl overflow-hidden mt-2 relative border" style={{ borderColor: ctBorder }}>
                      <img
                        src={ctHeroImageUrl}
                        alt="Hero preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Mockup Product Card Surface */}
                  <div className="p-3 border-t" style={{ borderColor: ctBorder }}>
                    <div
                      className="p-3 rounded-xl border space-y-2 shadow-2xs"
                      style={{
                        backgroundColor: ctCardBg,
                        borderColor: ctBorder,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold" style={{ color: ctText }}>
                          Featured Product
                        </span>
                        <span className="text-[10px] font-bold" style={{ color: ctAccent }}>
                          ₹1,499
                        </span>
                      </div>
                      <div className="h-16 bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center text-[10px] text-slate-400">
                        Product Visual
                      </div>
                      <button
                        type="button"
                        className={`w-full py-1 text-[9px] font-bold text-white shadow-2xs ${ctButtonRadius}`}
                        style={{ backgroundColor: ctPrimary }}
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>

                  {/* Mockup Footer */}
                  <div
                    className="p-3 text-[9px] text-center border-t text-white/80"
                    style={{ backgroundColor: ctFooterBg }}
                  >
                    <span>© {new Date().getFullYear()} {ctName.trim() || "Brand Store"}. Powered by AVRO.</span>
                  </div>
                </div>

                {/* Swatches strip */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <span className="text-[10px] font-bold text-slate-500 block">Active Theme Palette:</span>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 text-center">
                      <div className="h-6 rounded-lg border border-black/10" style={{ backgroundColor: ctPrimary }} />
                      <span className="text-[9px] text-slate-400 mt-0.5 block font-mono">Primary</span>
                    </div>
                    <div className="flex-1 text-center">
                      <div className="h-6 rounded-lg border border-black/10" style={{ backgroundColor: ctAccent }} />
                      <span className="text-[9px] text-slate-400 mt-0.5 block font-mono">Accent</span>
                    </div>
                    <div className="flex-1 text-center">
                      <div className="h-6 rounded-lg border border-black/10" style={{ backgroundColor: ctBackground }} />
                      <span className="text-[9px] text-slate-400 mt-0.5 block font-mono">Backdrop</span>
                    </div>
                    <div className="flex-1 text-center">
                      <div className="h-6 rounded-lg border border-black/10" style={{ backgroundColor: ctCardBg }} />
                      <span className="text-[9px] text-slate-400 mt-0.5 block font-mono">Surface</span>
                    </div>
                    <div className="flex-1 text-center">
                      <div className="h-6 rounded-lg border border-black/10" style={{ backgroundColor: ctText }} />
                      <span className="text-[9px] text-slate-400 mt-0.5 block font-mono">Text</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>

              <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSaveCustomTheme(false)}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-xs transition shadow-2xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5 text-slate-600" />
                  <span>Save to Custom Library</span>
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSaveCustomTheme(true)}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs transition shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isSaving ? "Saving..." : "Save & Activate on Storefront"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Plan Upgrade Modal */}
      {upgradeModalOpen && (
        <UpgradePlanModal
          isOpen={upgradeModalOpen}
          onClose={() => setUpgradeModalOpen(false)}
          currentPlan={permissions?.plan || "BASIC"}
          recommendedTarget="GROW"
          onSuccess={() => {
            loadTheme();
          }}
        />
      )}

      {/* Hero Banner & Slides Image Studio Modal for Crop & Resize */}
      {isCropperOpen && (
        <ImageCropResizeModal
          isOpen={isCropperOpen}
          initialImageUrl={cropperTargetUrl}
          title={
            editingCropField === "mobile"
              ? "Mobile Hero Portrait Studio · Crop & Resize"
              : "Desktop Hero Studio · Crop & Resize"
          }
          defaultAspect={editingCropField === "mobile" ? "4:5" : "16:9"}
          onClose={() => setIsCropperOpen(false)}
          onSave={handleCropperSave}
        />
      )}
    </div>
  );
}
