"use client";

import { useRef, useState } from "react";
import {
  Monitor,
  Smartphone,
  Upload,
  Trash2,
  RotateCcw,
  Loader2,
  Sparkles,
  Move,
} from "lucide-react";
import {
  bgFocusToCssPosition,
  DEFAULT_DESKTOP_HERO_TITLE_CONFIG,
  DEFAULT_MOBILE_HERO_TITLE_CONFIG,
  getHeroTitlePreviewStyle,
  HeroBgFocus,
  HeroTitleAlign,
  HeroViewportTitleConfig,
  normalizeHeroViewportConfig,
} from "@/lib/hero-title";

interface HeroPngTitleEditorProps {
  desktopBgUrl: string;
  mobileBgUrl?: string;
  titleImageUrl?: string;
  desktopConfig?: Partial<HeroViewportTitleConfig>;
  mobileConfig?: Partial<HeroViewportTitleConfig>;
  titleShadow?: boolean;
  ctaLabel?: string;
  onChange: (patch: {
    titleImageUrl?: string;
    mobileImageUrl?: string;
    desktopTitleConfig?: HeroViewportTitleConfig;
    mobileTitleConfig?: HeroViewportTitleConfig;
    titleShadow?: boolean;
  }) => void;
}

const ALIGN_GRID: Array<{ value: HeroTitleAlign; label: string }> = [
  { value: "top-left", label: "Top L" },
  { value: "top-center", label: "Top" },
  { value: "top-right", label: "Top R" },
  { value: "center-left", label: "Mid L" },
  { value: "center", label: "Center" },
  { value: "center-right", label: "Mid R" },
  { value: "bottom-left", label: "Bot L" },
  { value: "bottom-center", label: "Bot" },
  { value: "bottom-right", label: "Bot R" },
];

const BG_FOCUS_OPTIONS: Array<{ value: HeroBgFocus; label: string }> = [
  { value: "top", label: "Top" },
  { value: "center", label: "Center" },
  { value: "bottom", label: "Bottom" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];

export function HeroPngTitleEditor({
  desktopBgUrl,
  mobileBgUrl = "",
  titleImageUrl = "",
  desktopConfig,
  mobileConfig,
  titleShadow = true,
  ctaLabel = "SHOP COLLECTION",
  onChange,
}: HeroPngTitleEditorProps) {
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [uploadingPng, setUploadingPng] = useState(false);
  const [uploadingMobileBg, setUploadingMobileBg] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const pngInputRef = useRef<HTMLInputElement>(null);
  const mobileBgInputRef = useRef<HTMLInputElement>(null);

  const dCfg = normalizeHeroViewportConfig(desktopConfig, DEFAULT_DESKTOP_HERO_TITLE_CONFIG);
  const mCfg = normalizeHeroViewportConfig(mobileConfig, DEFAULT_MOBILE_HERO_TITLE_CONFIG);
  const activeCfg = previewDevice === "desktop" ? dCfg : mCfg;

  const updateActiveCfg = (patch: Partial<HeroViewportTitleConfig>) => {
    if (previewDevice === "desktop") {
      onChange({ desktopTitleConfig: { ...dCfg, ...patch } });
    } else {
      onChange({ mobileTitleConfig: { ...mCfg, ...patch } });
    }
  };

  // Upload transparent PNG / image directly without JPEG conversion to keep transparency crisp
  const uploadRawAsset = async (
    file: File,
    field: "titleImageUrl" | "mobileImageUrl",
    setBusy: (b: boolean) => void
  ) => {
    if (!file) return;
    setUploadError(null);
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (data && data.success && (data.url || data.assets?.[0]?.fileUrl)) {
        const uploadedUrl = data.url || data.assets[0].fileUrl;
        onChange({ [field]: uploadedUrl });
      } else {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (typeof ev.target?.result === "string") {
            onChange({ [field]: ev.target.result });
          }
        };
        reader.readAsDataURL(file);
      }
    } catch {
      setUploadError("Upload failed. Please try a smaller PNG or paste a direct URL.");
    } finally {
      setBusy(false);
    }
  };

  const activePreviewBg =
    previewDevice === "mobile" && mobileBgUrl
      ? mobileBgUrl
      : desktopBgUrl || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1600&q=85";

  return (
    <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/35 space-y-4 text-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 pb-3">
        <div>
          <span className="font-extrabold text-slate-900 flex items-center gap-1.5 text-xs">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            PNG Hero Title &amp; Desktop / Mobile Layout
          </span>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Upload a transparent PNG title overlay and tune how it sits with the background photo on Desktop and Mobile separately.
          </p>
        </div>

        {/* Device Switcher */}
        <div className="inline-flex p-0.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <button
            type="button"
            onClick={() => setPreviewDevice("desktop")}
            className={`px-3 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1.5 transition cursor-pointer ${
              previewDevice === "desktop"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setPreviewDevice("mobile")}
            className={`px-3 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1.5 transition cursor-pointer ${
              previewDevice === "mobile"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Mobile
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[11px]">
          {uploadError}
        </div>
      )}

      {/* PNG Title Upload Row */}
      <div className="space-y-2 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
            Hero Title Graphic (Transparent PNG)
          </label>
          <div className="flex items-center gap-2">
            <input
              ref={pngInputRef}
              type="file"
              accept="image/png,image/webp,image/svg+xml,.png"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadRawAsset(file, "titleImageUrl", setUploadingPng);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={uploadingPng}
              onClick={() => pngInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {uploadingPng ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploadingPng ? "Uploading PNG..." : titleImageUrl ? "Change PNG Title" : "Upload PNG Title"}</span>
            </button>
            {titleImageUrl && (
              <button
                type="button"
                onClick={() => onChange({ titleImageUrl: "" })}
                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Remove
              </button>
            )}
          </div>
        </div>

        <input
          type="text"
          value={titleImageUrl}
          onChange={(e) => onChange({ titleImageUrl: e.target.value })}
          placeholder="Paste transparent PNG URL or click Upload PNG Title above..."
          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-mono text-[11px]"
        />
      </div>

      {/* Live Responsive Desktop / Mobile Preview Canvas */}
      <div className="bg-slate-900/95 p-3 rounded-2xl border border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-300 px-1">
          <span>
            Live {previewDevice === "desktop" ? "Desktop (Widescreen)" : "Mobile (Vertical)"} Preview
          </span>
          <span className="text-indigo-300">
            Bg Focus: {activeCfg.bgFocus} · PNG Width: {activeCfg.widthPercent}%
          </span>
        </div>

        <div
          className={`relative overflow-hidden bg-[#FAF7F5] border border-white/10 mx-auto transition-all duration-300 ${
            previewDevice === "desktop"
              ? "w-full aspect-[16/7.8]"
              : "w-[220px] sm:w-[250px] aspect-[3/4] rounded-xl shadow-2xl"
          }`}
        >
          <img
            src={activePreviewBg}
            alt="Hero Background Preview"
            style={{ objectPosition: bgFocusToCssPosition(activeCfg.bgFocus) }}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/10 to-transparent pointer-events-none" />

          {/* Safe Area for PNG Title (above bottom CTA) */}
          <div className="absolute inset-x-3 sm:inset-x-8 top-3 sm:top-5 bottom-12 sm:bottom-14 pointer-events-none">
            {titleImageUrl ? (
              <div style={getHeroTitlePreviewStyle(activeCfg)}>
                <img
                  src={titleImageUrl}
                  alt="PNG Hero Title Preview"
                  className={`w-full h-auto max-h-full object-contain ${
                    titleShadow ? "drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]" : ""
                  }`}
                />
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="px-2.5 py-1 rounded bg-black/50 text-white/80 text-[10px] font-semibold">
                  Upload a PNG title above to preview &amp; position it
                </span>
              </div>
            )}
          </div>

          {/* CTA Safe Reference */}
          <div className="absolute bottom-3 inset-x-0 flex justify-center pointer-events-none">
            <span className="px-3.5 py-1 bg-white text-black text-[9px] font-bold uppercase tracking-[0.18em] shadow-md">
              {ctaLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Controls for Active Viewport (Desktop or Mobile) */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 text-indigo-600" />
            Adjust {previewDevice === "desktop" ? "Desktop" : "Mobile"} Placement &amp; Background
          </span>
          <button
            type="button"
            onClick={() =>
              updateActiveCfg(
                previewDevice === "desktop"
                  ? DEFAULT_DESKTOP_HERO_TITLE_CONFIG
                  : DEFAULT_MOBILE_HERO_TITLE_CONFIG
              )
            }
            className="text-[11px] font-bold text-slate-500 hover:text-indigo-600 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset {previewDevice === "desktop" ? "Desktop" : "Mobile"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 9-Point Title Alignment Grid */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5 text-[11px]">
              PNG Title Position ({previewDevice === "desktop" ? "Desktop" : "Mobile"})
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {ALIGN_GRID.map((cell) => {
                const isSelected = activeCfg.align === cell.value;
                return (
                  <button
                    key={cell.value}
                    type="button"
                    onClick={() => updateActiveCfg({ align: cell.value })}
                    className={`py-1.5 rounded-lg border text-[10.5px] font-bold transition cursor-pointer ${
                      isSelected
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {cell.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Width & Fine Nudge Sliders */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                <span>PNG Width Size</span>
                <span className="font-mono text-indigo-700">{activeCfg.widthPercent}%</span>
              </div>
              <input
                type="range"
                min={15}
                max={92}
                step={1}
                value={activeCfg.widthPercent}
                onChange={(e) => updateActiveCfg({ widthPercent: Number(e.target.value) })}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[10.5px] font-bold text-slate-600 mb-1">
                  <span>Horizontal Shift</span>
                  <span className="font-mono">{activeCfg.offsetXPercent > 0 ? `+${activeCfg.offsetXPercent}%` : `${activeCfg.offsetXPercent}%`}</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={1}
                  value={activeCfg.offsetXPercent}
                  onChange={(e) => updateActiveCfg({ offsetXPercent: Number(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10.5px] font-bold text-slate-600 mb-1">
                  <span>Vertical Shift</span>
                  <span className="font-mono">{activeCfg.offsetYPercent > 0 ? `+${activeCfg.offsetYPercent}%` : `${activeCfg.offsetYPercent}%`}</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={1}
                  value={activeCfg.offsetYPercent}
                  onChange={(e) => updateActiveCfg({ offsetYPercent: Number(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Background Photo Focal Point + Optional Mobile Photo + Shadow Toggle */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block font-bold text-slate-700 mb-1.5 text-[11px]">
              Background Photo Focal Alignment ({previewDevice === "desktop" ? "Desktop" : "Mobile"})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BG_FOCUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateActiveCfg({ bgFocus: opt.value })}
                  className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-bold transition cursor-pointer ${
                    activeCfg.bgFocus === opt.value
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {previewDevice === "mobile" ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 text-[11px]">
                    Mobile Background Photo (Optional)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={mobileBgInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadRawAsset(file, "mobileImageUrl", setUploadingMobileBg);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingMobileBg}
                      onClick={() => mobileBgInputRef.current?.click()}
                      className="text-[10.5px] font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      {uploadingMobileBg ? "Uploading..." : "Upload Mobile Photo"}
                    </button>
                    {mobileBgUrl && (
                      <button
                        type="button"
                        onClick={() => onChange({ mobileImageUrl: "" })}
                        className="text-[10.5px] font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={mobileBgUrl}
                  onChange={(e) => onChange({ mobileImageUrl: e.target.value })}
                  placeholder="Optional separate portrait image URL for mobile..."
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-mono text-[10.5px]"
                />
              </div>
            ) : (
              <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <input
                  type="checkbox"
                  checked={titleShadow}
                  onChange={(e) => onChange({ titleShadow: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600"
                />
                <span className="font-bold text-slate-700 text-[11px]">
                  Add subtle contrast drop-shadow under PNG Title
                </span>
              </label>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
