"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { AvroThemeDefinition } from "@/lib/themes-registry";
import {
  DEFAULT_DESKTOP_HERO_TITLE_CONFIG,
  DEFAULT_MOBILE_HERO_TITLE_CONFIG,
  getHeroBgCssVars,
  getHeroTitleCssVars,
  HeroViewportTitleConfig,
  normalizeHeroViewportConfig,
} from "@/lib/hero-title";

export type HeroTitlePosition =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "center"
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "hidden"
  | "none";

export interface HeroBannerSlide {
  id: string;
  mediaType: "image" | "video";
  mediaUrl: string;
  mobileImageUrl?: string;
  badge?: string;
  title?: string;
  titleImageUrl?: string;
  desktopTitleConfig?: Partial<HeroViewportTitleConfig>;
  mobileTitleConfig?: Partial<HeroViewportTitleConfig>;
  titleShadow?: boolean;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  titlePosition?: HeroTitlePosition;
  showTitle?: boolean;
}

interface HeroBannerSliderProps {
  slides?: HeroBannerSlide[];
  fallbackImage: string;
  fallbackMobileImage?: string;
  fallbackTitle: string;
  fallbackTitleImageUrl?: string;
  fallbackDesktopTitleConfig?: Partial<HeroViewportTitleConfig>;
  fallbackMobileTitleConfig?: Partial<HeroViewportTitleConfig>;
  fallbackTitleShadow?: boolean;
  fallbackTagline: string;
  themeDef: AvroThemeDefinition;
  isDarkHero: boolean;
  primaryColor: string;
  accentColor: string;
  buttonRadius: string;
  titlePosition?: HeroTitlePosition;
  showTitle?: boolean;
}

export function HeroBannerSlider({
  slides = [],
  fallbackImage,
  fallbackMobileImage,
  fallbackTitle,
  fallbackTitleImageUrl,
  fallbackDesktopTitleConfig,
  fallbackMobileTitleConfig,
  fallbackTitleShadow = true,
  fallbackTagline,
  themeDef,
  isDarkHero,
  primaryColor,
  accentColor,
  buttonRadius,
  titlePosition: globalTitlePosition = "center",
  showTitle: globalShowTitle = true,
}: HeroBannerSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const videoRefs = useRef<{ [key: number]: HTMLVideoElement | null }>({});

  const activeSlides = Array.isArray(slides) && slides.length > 0 ? slides : [];
  const totalSlides = activeSlides.length;

  // Auto-advance slides every 5.5s unless paused
  useEffect(() => {
    if (totalSlides <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % totalSlides);
    }, 5500);

    return () => clearInterval(timer);
  }, [totalSlides, isPaused]);

  // Restart video on active slide
  useEffect(() => {
    if (totalSlides > 0 && activeSlides[currentIndex]?.mediaType === "video") {
      const vid = videoRefs.current[currentIndex];
      if (vid) {
        vid.currentTime = 0;
        vid.play().catch(() => {});
      }
    }
  }, [currentIndex, totalSlides]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  // Mobile Touch Swipe Handling
  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    setIsPaused(false);
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;

    if (diff > 45) {
      handleNext();
    } else if (diff < -45) {
      handlePrev();
    }
    setTouchStartX(null);
  };

  const getPositionClasses = (pos: HeroTitlePosition) => {
    switch (pos) {
      case "top":
        return "absolute top-8 sm:top-14 inset-x-0 px-6 sm:px-12 text-center flex flex-col items-center justify-start z-15 pointer-events-none";
      case "bottom":
        return "absolute bottom-24 sm:bottom-28 inset-x-0 px-6 sm:px-12 text-center flex flex-col items-center justify-end z-15 pointer-events-none";
      case "left":
        return "absolute left-6 sm:left-14 md:left-20 top-1/2 -translate-y-1/2 max-w-xl text-left flex flex-col items-start justify-center z-15 pointer-events-none";
      case "right":
        return "absolute right-6 sm:right-14 md:right-20 top-1/2 -translate-y-1/2 max-w-xl text-right flex flex-col items-end justify-center z-15 pointer-events-none";
      case "center":
      default:
        return "relative z-10 max-w-4xl mx-auto px-6 sm:px-8 py-14 sm:py-20 text-center flex flex-col items-center justify-center w-full space-y-3.5";
    }
  };

  // Ignore placeholder punctuation-only strings (e.g., ".", "..", ".,") so clean photography isn't covered by dots
  const hasMeaningfulText = (val?: string | null) => {
    if (!val) return false;
    const stripped = val.replace(/[\s.,\-_]+/g, "");
    return stripped.length > 0;
  };

  // Upgrade Unsplash CDN parameters for Retina/4K hero crispness
  const getCrispHeroUrl = (url: string) => {
    if (!url) return url;
    if (url.includes("images.unsplash.com")) {
      try {
        const u = new URL(url);
        u.searchParams.set("w", "2400");
        u.searchParams.set("q", "95");
        u.searchParams.set("auto", "format");
        u.searchParams.set("fit", "crop");
        return u.toString();
      } catch {
        return url;
      }
    }
    return url;
  };

  // 1. Single Fallback Hero Banner (No Slides) — Crisp Proportional Framing (Vedhika Style)
  if (totalSlides === 0) {
    const dCfg = normalizeHeroViewportConfig(
      fallbackDesktopTitleConfig,
      { ...DEFAULT_DESKTOP_HERO_TITLE_CONFIG, align: globalTitlePosition }
    );
    const mCfg = normalizeHeroViewportConfig(
      fallbackMobileTitleConfig,
      { ...DEFAULT_MOBILE_HERO_TITLE_CONFIG, align: globalTitlePosition }
    );
    const hasPngTitle = Boolean(fallbackTitleImageUrl && fallbackTitleImageUrl.trim().length > 0);
    const isHidden = globalShowTitle === false || globalTitlePosition === "hidden" || globalTitlePosition === "none";
    const showPngBlock = !isHidden && hasPngTitle;
    const showTextBlock =
      !isHidden &&
      !hasPngTitle &&
      (hasMeaningfulText(fallbackTitle) || hasMeaningfulText(fallbackTagline));

    return (
      <div className="relative w-full overflow-hidden h-[58vh] min-h-[380px] max-h-[540px] sm:h-auto sm:aspect-[16/9] md:aspect-[16/8.2] lg:aspect-[16/7.6] sm:max-h-[680px] flex items-center justify-center select-none bg-[#FAF7F5]">
        {/* Background Ad Image - Desktop & optional Mobile image + Responsive Focal Point */}
        <picture className="absolute inset-0 w-full h-full">
          {fallbackMobileImage && (
            <source media="(max-width: 767px)" srcSet={getCrispHeroUrl(fallbackMobileImage)} />
          )}
          <img
            src={getCrispHeroUrl(fallbackImage)}
            alt={hasMeaningfulText(fallbackTitle) ? fallbackTitle : "Featured Hero Banner"}
            fetchPriority="high"
            decoding="sync"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "/aithrithi-hero.jpg";
            }}
            style={getHeroBgCssVars(mCfg, dCfg)}
            className="w-full h-full object-cover hero-bg-focal"
          />
        </picture>

        {/* Subtle Bottom Vignette Only — Keeps hero photography bright, crisp & vibrant */}
        <div
          className={`absolute inset-0 pointer-events-none ${
            showPngBlock || showTextBlock
              ? "bg-gradient-to-t from-black/40 via-black/10 to-black/5"
              : "bg-gradient-to-t from-black/20 via-transparent to-transparent"
          }`}
        />

        {/* PNG Title Overlay adjusted per Desktop & Mobile */}
        {showPngBlock && (
          <div className="absolute inset-x-4 sm:inset-x-10 md:inset-x-16 top-4 sm:top-8 bottom-20 sm:bottom-24 z-15 pointer-events-none">
            <div style={getHeroTitleCssVars(mCfg, dCfg)} className="hero-png-title-box">
              <img
                src={fallbackTitleImageUrl}
                alt={hasMeaningfulText(fallbackTitle) ? fallbackTitle : "Hero Title"}
                className={`w-full h-auto max-h-full object-contain ${
                  fallbackTitleShadow ? "drop-shadow-[0_6px_22px_rgba(0,0,0,0.45)]" : ""
                }`}
              />
            </div>
          </div>
        )}

        {/* Fallback Text Title Block */}
        {showTextBlock && (
          <div className={getPositionClasses(globalTitlePosition)}>
            {hasMeaningfulText(fallbackTitle) && (
              <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-sans font-medium text-white tracking-tight leading-snug drop-shadow-md max-w-2xl">
                {fallbackTitle}
              </h1>
            )}

            {hasMeaningfulText(fallbackTagline) && (
              <p className="text-xs sm:text-sm text-slate-100 max-w-md font-sans font-normal leading-relaxed drop-shadow-sm mt-2">
                {fallbackTagline}
              </p>
            )}
          </div>
        )}

        {/* SHOP NOW / SHOP COLLECTION BUTTON — Anchored Gracefully to Bottom */}
        <div className="absolute bottom-7 sm:bottom-10 inset-x-0 flex justify-center z-20 pointer-events-auto px-4">
          <Link
            href="/shop"
            className="inline-block px-7 py-3 sm:px-9 sm:py-3.5 text-xs sm:text-[13px] font-sans font-bold uppercase tracking-[0.2em] bg-white text-black hover:bg-[#DEB660] hover:text-black transition-all duration-300 rounded-none shadow-xl active:scale-95 border border-black/10"
          >
            SHOP NOW
          </Link>
        </div>

        {/* Edge Arrow Boxes (Vedhika Style) */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-10 sm:w-10 sm:h-12 bg-white text-black border border-slate-200/90 shadow-md flex items-center justify-center z-20 pointer-events-none opacity-90">
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-black" />
        </div>
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-10 sm:w-10 sm:h-12 bg-white text-black border border-slate-200/90 shadow-md flex items-center justify-center z-20 pointer-events-none opacity-90">
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-black" />
        </div>
      </div>
    );
  }

  // 2. Dynamic Active Ads / Slider Hero Banner
  const currentSlide = activeSlides[currentIndex];
  const effectiveTitlePosition: HeroTitlePosition =
    currentSlide?.titlePosition || globalTitlePosition;
  const rawTitle = currentSlide?.title;
  const rawSubtitle = currentSlide?.subtitle;
  const slideTitle = hasMeaningfulText(rawTitle) ? rawTitle : "";
  const slideSubtitle = hasMeaningfulText(rawSubtitle) ? rawSubtitle : "";
  const slideTitleImageUrl =
    currentSlide?.titleImageUrl && currentSlide.titleImageUrl.trim().length > 0
      ? currentSlide.titleImageUrl
      : fallbackTitleImageUrl || "";
  const slideDesktopCfg = normalizeHeroViewportConfig(
    currentSlide?.desktopTitleConfig || fallbackDesktopTitleConfig,
    { ...DEFAULT_DESKTOP_HERO_TITLE_CONFIG, align: effectiveTitlePosition }
  );
  const slideMobileCfg = normalizeHeroViewportConfig(
    currentSlide?.mobileTitleConfig || fallbackMobileTitleConfig,
    { ...DEFAULT_MOBILE_HERO_TITLE_CONFIG, align: effectiveTitlePosition }
  );
  const slideTitleShadow =
    currentSlide?.titleShadow !== undefined ? currentSlide.titleShadow : fallbackTitleShadow;
  const isSlideHidden =
    currentSlide?.showTitle === false ||
    globalShowTitle === false ||
    effectiveTitlePosition === "hidden" ||
    effectiveTitlePosition === "none";
  const showSlidePngTitle = !isSlideHidden && Boolean(slideTitleImageUrl);
  const isSlideTitleVisible =
    !isSlideHidden && !showSlidePngTitle && Boolean(slideTitle || slideSubtitle);

  const ctaText = currentSlide?.ctaText || "Shop Collection";
  const ctaLink = currentSlide?.ctaLink || "/shop";

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full overflow-hidden h-[58vh] min-h-[380px] max-h-[540px] sm:h-auto sm:aspect-[16/9] md:aspect-[16/8.2] lg:aspect-[16/7.6] sm:max-h-[680px] flex items-center justify-center select-none touch-pan-y bg-[#FAF7F5] group"
    >
      {/* Animated Crossfade Slideshow */}
      <div className="absolute inset-0 w-full h-full">
        {activeSlides.map((slide, idx) => {
          const isActive = idx === currentIndex;
          const sDCfg = normalizeHeroViewportConfig(
            slide.desktopTitleConfig || fallbackDesktopTitleConfig,
            DEFAULT_DESKTOP_HERO_TITLE_CONFIG
          );
          const sMCfg = normalizeHeroViewportConfig(
            slide.mobileTitleConfig || fallbackMobileTitleConfig,
            DEFAULT_MOBILE_HERO_TITLE_CONFIG
          );
          const sMobileImg = slide.mobileImageUrl || fallbackMobileImage;
          return (
            <div
              key={slide.id || idx}
              aria-hidden={!isActive}
              className={`absolute inset-0 w-full h-full transform-gpu will-change-[opacity] transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              {slide.mediaType === "video" ? (
                <video
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                  }}
                  src={slide.mediaUrl}
                  autoPlay={isActive}
                  loop
                  muted
                  playsInline
                  preload={idx === 0 ? "auto" : "metadata"}
                  style={getHeroBgCssVars(sMCfg, sDCfg)}
                  className="w-full h-full object-cover hero-bg-focal"
                />
              ) : (
                <picture className="block w-full h-full">
                  {sMobileImg && (
                    <source media="(max-width: 767px)" srcSet={getCrispHeroUrl(sMobileImg)} />
                  )}
                  <img
                    src={getCrispHeroUrl(slide.mediaUrl)}
                    alt={hasMeaningfulText(slide.title) ? slide.title! : "Hero Banner"}
                    style={getHeroBgCssVars(sMCfg, sDCfg)}
                    className="w-full h-full object-cover hero-bg-focal transform-gpu"
                    loading={idx <= 1 ? "eager" : "lazy"}
                    fetchPriority={idx === 0 ? "high" : "low"}
                    decoding={idx === 0 ? "sync" : "async"}
                  />
                </picture>
              )}

              {/* Minimal Bottom Vignette Only — Preserves full hero image sharpness & brightness */}
              <div
                className={`absolute inset-0 pointer-events-none transition-opacity duration-700 ${
                  isSlideTitleVisible || showSlidePngTitle
                    ? "bg-gradient-to-t from-black/40 via-black/10 to-black/5"
                    : "bg-gradient-to-t from-black/20 via-transparent to-transparent"
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Floating Transparent PNG Hero Title (Adjusted Independently for Desktop & Mobile) */}
      {showSlidePngTitle && (
        <div
          key={`png-${currentSlide?.id || currentIndex}`}
          className="absolute inset-x-4 sm:inset-x-10 md:inset-x-16 top-4 sm:top-8 bottom-20 sm:bottom-24 z-15 pointer-events-none animate-in fade-in duration-700"
        >
          <div style={getHeroTitleCssVars(slideMobileCfg, slideDesktopCfg)} className="hero-png-title-box">
            <img
              src={slideTitleImageUrl}
              alt={slideTitle || "Hero Title"}
              className={`w-full h-auto max-h-full object-contain ${
                slideTitleShadow ? "drop-shadow-[0_6px_22px_rgba(0,0,0,0.45)]" : ""
              }`}
            />
          </div>
        </div>
      )}

      {/* Floating Content Over Background (Animated Entrance on Slide Change) */}
      {isSlideTitleVisible && (slideTitle || slideSubtitle) && (
        <div
          key={`content-${currentSlide?.id || currentIndex}`}
          className={`${getPositionClasses(effectiveTitlePosition)} animate-in fade-in slide-in-from-bottom-4 duration-700`}
        >
          {slideTitle && (
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-sans font-medium text-white tracking-tight leading-snug drop-shadow-md max-w-2xl">
              {slideTitle}
            </h1>
          )}

          {slideSubtitle && (
            <p className="text-xs sm:text-sm text-slate-100 max-w-md font-sans font-normal leading-relaxed drop-shadow-sm mt-2">
              {slideSubtitle}
            </p>
          )}
        </div>
      )}

      {/* SHOP NOW / SHOP COLLECTION BUTTON — Anchored to the Bottom of Hero Section */}
      <div
        key={`cta-${currentSlide?.id || currentIndex}`}
        className="absolute bottom-7 sm:bottom-10 inset-x-0 flex justify-center z-20 pointer-events-auto px-4 animate-in fade-in slide-in-from-bottom-2 duration-700"
      >
        <Link
          href={ctaLink}
          className="inline-block px-7 py-3 sm:px-9 sm:py-3.5 text-xs sm:text-[13px] font-sans font-bold uppercase tracking-[0.2em] bg-white text-black hover:bg-[#DEB660] hover:text-black transition-all duration-300 rounded-none shadow-xl active:scale-95 border border-black/10"
        >
          {ctaText}
        </Link>
      </div>

      {/* Slide Navigation Pagination Dots at Bottom */}
      {totalSlides > 1 && (
        <div className="absolute bottom-3 sm:bottom-4 left-0 right-0 flex items-center justify-center gap-1.5 z-20 pointer-events-auto">
          {activeSlides.map((_, dotIdx) => (
            <button
              key={dotIdx}
              type="button"
              onClick={() => setCurrentIndex(dotIdx)}
              className={`h-1 transition-all duration-300 cursor-pointer rounded-none ${
                currentIndex === dotIdx
                  ? "w-6 bg-[#DEB660] shadow-xs"
                  : "w-2 bg-white/60 hover:bg-white"
              }`}
              aria-label={`Go to slide ${dotIdx + 1}`}
            />
          ))}
        </div>
      )}

      {/* Left / Right White Square Arrow Controls Flush with Edges (Vedhika Style) */}
      {totalSlides > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-10 sm:w-10 sm:h-12 bg-white text-black border border-slate-200/90 shadow-md flex items-center justify-center z-20 cursor-pointer active:scale-95 transition-all hover:bg-slate-50"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-black" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-10 sm:w-10 sm:h-12 bg-white text-black border border-slate-200/90 shadow-md flex items-center justify-center z-20 cursor-pointer active:scale-95 transition-all hover:bg-slate-50"
            aria-label="Next slide"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-black" />
          </button>
        </>
      )}
    </div>
  );
}
