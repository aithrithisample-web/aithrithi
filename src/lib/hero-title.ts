import type { CSSProperties } from "react";

export type HeroTitleAlign =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "hidden"
  | "none";

export type HeroBgFocus = "center" | "top" | "bottom" | "left" | "right";

export interface HeroViewportTitleConfig {
  align: HeroTitleAlign;
  widthPercent: number;
  offsetXPercent: number;
  offsetYPercent: number;
  bgFocus: HeroBgFocus;
}

export const DEFAULT_DESKTOP_HERO_TITLE_CONFIG: HeroViewportTitleConfig = {
  align: "center",
  widthPercent: 42,
  offsetXPercent: 0,
  offsetYPercent: 0,
  bgFocus: "center",
};

export const DEFAULT_MOBILE_HERO_TITLE_CONFIG: HeroViewportTitleConfig = {
  align: "center",
  widthPercent: 74,
  offsetXPercent: 0,
  offsetYPercent: 0,
  bgFocus: "center",
};

export function mapLegacyAlign(align?: string | null): HeroTitleAlign {
  switch (align) {
    case "top":
      return "top-center";
    case "bottom":
      return "bottom-center";
    case "left":
      return "center-left";
    case "right":
      return "center-right";
    case "top-left":
    case "top-center":
    case "top-right":
    case "center-left":
    case "center":
    case "center-right":
    case "bottom-left":
    case "bottom-center":
    case "bottom-right":
    case "hidden":
    case "none":
      return align;
    default:
      return "center";
  }
}

export function normalizeHeroViewportConfig(
  input: Partial<HeroViewportTitleConfig> | undefined | null,
  fallback: HeroViewportTitleConfig
): HeroViewportTitleConfig {
  const src = input || {};
  const align = mapLegacyAlign(src.align || fallback.align);
  const widthPercent = Math.min(95, Math.max(12, Number(src.widthPercent ?? fallback.widthPercent) || fallback.widthPercent));
  const offsetXPercent = Math.min(40, Math.max(-40, Number(src.offsetXPercent ?? fallback.offsetXPercent) || 0));
  const offsetYPercent = Math.min(40, Math.max(-40, Number(src.offsetYPercent ?? fallback.offsetYPercent) || 0));
  const validFocus: HeroBgFocus[] = ["center", "top", "bottom", "left", "right"];
  const bgFocus: HeroBgFocus = validFocus.includes(src.bgFocus as HeroBgFocus)
    ? (src.bgFocus as HeroBgFocus)
    : fallback.bgFocus;

  return {
    align,
    widthPercent,
    offsetXPercent,
    offsetYPercent,
    bgFocus,
  };
}

function getAnchorCoords(align: HeroTitleAlign): {
  baseX: number;
  baseY: number;
  tx: number;
  ty: number;
} {
  const norm = mapLegacyAlign(align);
  switch (norm) {
    case "top-left":
      return { baseX: 0, baseY: 0, tx: 0, ty: 0 };
    case "top-center":
      return { baseX: 50, baseY: 0, tx: -50, ty: 0 };
    case "top-right":
      return { baseX: 100, baseY: 0, tx: -100, ty: 0 };
    case "center-left":
      return { baseX: 0, baseY: 50, tx: 0, ty: -50 };
    case "center-right":
      return { baseX: 100, baseY: 50, tx: -100, ty: -50 };
    case "bottom-left":
      return { baseX: 0, baseY: 100, tx: 0, ty: -100 };
    case "bottom-center":
      return { baseX: 50, baseY: 100, tx: -50, ty: -100 };
    case "bottom-right":
      return { baseX: 100, baseY: 100, tx: -100, ty: -100 };
    case "center":
    default:
      return { baseX: 50, baseY: 50, tx: -50, ty: -50 };
  }
}

export function bgFocusToCssPosition(focus: HeroBgFocus): string {
  switch (focus) {
    case "top":
      return "center top";
    case "bottom":
      return "center bottom";
    case "left":
      return "left center";
    case "right":
      return "right center";
    case "center":
    default:
      return "center center";
  }
}

export function getHeroBgCssVars(
  mobileCfg: HeroViewportTitleConfig,
  desktopCfg: HeroViewportTitleConfig
): CSSProperties {
  return {
    "--hero-bg-pos-m": bgFocusToCssPosition(mobileCfg.bgFocus),
    "--hero-bg-pos-d": bgFocusToCssPosition(desktopCfg.bgFocus),
  } as CSSProperties;
}

export function getHeroTitleCssVars(
  mobileCfg: HeroViewportTitleConfig,
  desktopCfg: HeroViewportTitleConfig
): CSSProperties {
  const m = getAnchorCoords(mobileCfg.align);
  const d = getAnchorCoords(desktopCfg.align);

  return {
    "--hero-w-m": `${mobileCfg.widthPercent}%`,
    "--hero-l-m": `calc(${m.baseX}% + ${mobileCfg.offsetXPercent}%)`,
    "--hero-t-m": `calc(${m.baseY}% + ${mobileCfg.offsetYPercent}%)`,
    "--hero-tx-m": `${m.tx}%`,
    "--hero-ty-m": `${m.ty}%`,
    "--hero-w-d": `${desktopCfg.widthPercent}%`,
    "--hero-l-d": `calc(${d.baseX}% + ${desktopCfg.offsetXPercent}%)`,
    "--hero-t-d": `calc(${d.baseY}% + ${desktopCfg.offsetYPercent}%)`,
    "--hero-tx-d": `${d.tx}%`,
    "--hero-ty-d": `${d.ty}%`,
  } as CSSProperties;
}

export function getHeroTitlePreviewStyle(cfg: HeroViewportTitleConfig): CSSProperties {
  const c = getAnchorCoords(cfg.align);
  return {
    position: "absolute",
    width: `${cfg.widthPercent}%`,
    maxHeight: "88%",
    left: `calc(${c.baseX}% + ${cfg.offsetXPercent}%)`,
    top: `calc(${c.baseY}% + ${cfg.offsetYPercent}%)`,
    transform: `translate(${c.tx}%, ${c.ty}%)`,
  };
}
