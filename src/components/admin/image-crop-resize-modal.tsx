"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Upload,
  Crop,
  Maximize2,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Check,
  ZoomIn,
  ZoomOut,
  Sliders,
  ImageIcon,
  Loader2,
  RefreshCw,
  Lock,
  Unlock,
  Sparkles,
} from "lucide-react";

export type AspectRatioOption = "free" | "1:1" | "16:9" | "4:5" | "4:3" | "21:9";

export interface ImageCropResizeModalProps {
  isOpen: boolean;
  initialImageUrl?: string;
  title?: string;
  defaultAspect?: AspectRatioOption;
  onClose: () => void;
  onSave: (processedUrl: string, metadata?: { width: number; height: number; fileName: string }) => void;
}

export default function ImageCropResizeModal({
  isOpen,
  initialImageUrl,
  title = "Image Studio · Crop, Resize & System Upload",
  defaultAspect = "free",
  onClose,
  onSave,
}: ImageCropResizeModalProps) {
  const [imageSrc, setImageSrc] = useState<string>("");
  const [fileName, setFileName] = useState<string>("image.jpg");
  const [naturalWidth, setNaturalWidth] = useState<number>(0);
  const [naturalHeight, setNaturalHeight] = useState<number>(0);

  // Crop Box in normalized coordinates (0 to 1 relative to displayed image)
  const [cropBox, setCropBox] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0.1,
    y: 0.1,
    w: 0.8,
    h: 0.8,
  });

  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>(defaultAspect);
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);

  // Resize target resolution (in pixels)
  const [targetWidth, setTargetWidth] = useState<number>(1200);
  const [targetHeight, setTargetHeight] = useState<number>(800);
  const [lockAspect, setLockAspect] = useState<boolean>(true);

  // UI States
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"crop" | "resize" | "presets">("crop");
  const [draggingHandle, setDraggingHandle] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [cropStart, setCropStart] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize or reset when modal opens or initialImageUrl changes
  useEffect(() => {
    if (isOpen) {
      if (initialImageUrl) {
        setImageSrc(initialImageUrl);
        // Extract filename from URL
        try {
          const parts = initialImageUrl.split("/");
          const last = parts[parts.length - 1].split("?")[0];
          if (last) setFileName(last);
        } catch (e) {}
      } else {
        setImageSrc("");
      }
      setZoom(1);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setAspectRatio(defaultAspect);
    }
  }, [isOpen, initialImageUrl, defaultAspect]);

  // Handle image load to capture natural dimensions
  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setNaturalWidth(img.naturalWidth);
    setNaturalHeight(img.naturalHeight);
    setTargetWidth(img.naturalWidth);
    setTargetHeight(img.naturalHeight);

    // Set initial crop box based on aspect ratio
    applyAspectRatio(aspectRatio, img.naturalWidth, img.naturalHeight);
  };

  const getAspectNumeric = (aspect: AspectRatioOption): number | null => {
    switch (aspect) {
      case "1:1":
        return 1;
      case "16:9":
        return 16 / 9;
      case "4:5":
        return 4 / 5;
      case "4:3":
        return 4 / 3;
      case "21:9":
        return 21 / 9;
      case "free":
      default:
        return null;
    }
  };

  const applyAspectRatio = useCallback(
    (aspect: AspectRatioOption, nw = naturalWidth, nh = naturalHeight) => {
      setAspectRatio(aspect);
      const ratio = getAspectNumeric(aspect);

      if (!ratio || nw === 0 || nh === 0) {
        setCropBox({ x: 0, y: 0, w: 1, h: 1 });
        if (nw > 0 && nh > 0) {
          setTargetWidth(nw);
          setTargetHeight(nh);
        }
        return;
      }

      const imgRatio = nw / nh;
      let newW = 1;
      let newH = 1;

      if (ratio > imgRatio) {
        // Crop box is wider than image: span full 100% width so zero horizontal pixels are wasted
        newW = 1;
        newH = imgRatio / ratio;
      } else {
        // Crop box is taller than image: span full 100% height
        newH = 1;
        newW = ratio / imgRatio;
      }

      // Center crop box
      const newX = (1 - newW) / 2;
      const newY = (1 - newH) / 2;

      setCropBox({
        x: Math.max(0, newX),
        y: Math.max(0, newY),
        w: Math.min(1, newW),
        h: Math.min(1, newH),
      });

      // Preserve crisp HD dimensions (minimum 1920px wide for widescreen hero/ad ratios)
      const rawCropWidth = Math.round(nw * newW);
      const isBannerAspect = aspect === "16:9" || aspect === "21:9";
      const computedWidth = isBannerAspect ? Math.max(1920, rawCropWidth) : Math.max(1080, rawCropWidth);
      const computedHeight = Math.round(computedWidth / ratio);
      setTargetWidth(computedWidth);
      setTargetHeight(computedHeight);
    },
    [naturalWidth, naturalHeight]
  );

  // File chosen from user system
  const handleSystemFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === "string") {
        setImageSrc(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag and Drop from system
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        if (typeof event.target?.result === "string") {
          setImageSrc(event.target.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Mouse / Touch handlers for Crop Box manipulation
  const startDrag = (handle: string, clientX: number, clientY: number) => {
    setDraggingHandle(handle);
    setDragStart({ x: clientX, y: clientY });
    setCropStart({ ...cropBox });
  };

  const handlePointerDown = (e: React.PointerEvent, handle: string) => {
    e.stopPropagation();
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    startDrag(handle, e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingHandle || !dragStart || !cropStart || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dx = (e.clientX - dragStart.x) / rect.width;
    const dy = (e.clientY - dragStart.y) / rect.height;

    const ratio = getAspectNumeric(aspectRatio);
    const imgRatio = naturalWidth > 0 && naturalHeight > 0 ? naturalWidth / naturalHeight : 1;

    let { x, y, w, h } = cropStart;

    if (draggingHandle === "center") {
      // Panning crop box
      x = Math.max(0, Math.min(1 - w, cropStart.x + dx));
      y = Math.max(0, Math.min(1 - h, cropStart.y + dy));
      setCropBox({ x, y, w, h });
      return;
    }

    // Handle corner and edge resizing
    if (draggingHandle.includes("e")) {
      w = Math.max(0.1, Math.min(1 - x, cropStart.w + dx));
      if (ratio) {
        h = Math.max(0.1, Math.min(1 - y, (w * imgRatio) / ratio));
      }
    }
    if (draggingHandle.includes("s")) {
      h = Math.max(0.1, Math.min(1 - y, cropStart.h + dy));
      if (ratio) {
        w = Math.max(0.1, Math.min(1 - x, (h * ratio) / imgRatio));
      }
    }
    if (draggingHandle.includes("w")) {
      const maxDx = cropStart.w - 0.1;
      const actualDx = Math.min(maxDx, Math.max(-cropStart.x, dx));
      x = cropStart.x + actualDx;
      w = cropStart.w - actualDx;
      if (ratio) {
        h = Math.max(0.1, Math.min(1 - y, (w * imgRatio) / ratio));
      }
    }
    if (draggingHandle.includes("n")) {
      const maxDy = cropStart.h - 0.1;
      const actualDy = Math.min(maxDy, Math.max(-cropStart.y, dy));
      y = cropStart.y + actualDy;
      h = cropStart.h - actualDy;
      if (ratio) {
        w = Math.max(0.1, Math.min(1 - x, (h * ratio) / imgRatio));
      }
    }

    setCropBox({
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
      w: Math.max(0.08, Math.min(1 - x, w)),
      h: Math.max(0.08, Math.min(1 - y, h)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggingHandle) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (err) {}
      setDraggingHandle(null);
      setDragStart(null);
      setCropStart(null);
    }
  };

  // Handle Direct Pixel Width/Height change in Resize Tab
  const handleWidthChange = (val: number) => {
    setTargetWidth(val);
    if (lockAspect && naturalWidth > 0 && naturalHeight > 0) {
      const ratio = cropBox.w / cropBox.h || naturalWidth / naturalHeight;
      setTargetHeight(Math.round(val / ratio));
    }
  };

  const handleHeightChange = (val: number) => {
    setTargetHeight(val);
    if (lockAspect && naturalWidth > 0 && naturalHeight > 0) {
      const ratio = cropBox.w / cropBox.h || naturalWidth / naturalHeight;
      setTargetWidth(Math.round(val * ratio));
    }
  };

  // Quick Preset Selection
  const applyPreset = (presetW: number, presetH: number, aspectLabel: AspectRatioOption) => {
    setTargetWidth(presetW);
    setTargetHeight(presetH);
    applyAspectRatio(aspectLabel);
  };

  // RENDER CANVAS & EXPORT IMAGE TO SERVER
  const handleApplyAndSave = async () => {
    if (!imageSrc) return;
    setIsProcessing(true);

    try {
      const img = new Image();
      if (!imageSrc.startsWith("data:")) {
        img.crossOrigin = "anonymous";
      }
      img.src = imageSrc;

      await new Promise((resolve, reject) => {
        if (img.complete && img.naturalWidth > 0) return resolve(true);
        img.onload = () => resolve(true);
        img.onerror = () => {
          if (img.crossOrigin) {
            const fallbackImg = new Image();
            fallbackImg.onload = () => resolve(true);
            fallbackImg.onerror = (err) => reject(err);
            fallbackImg.src = imageSrc;
          } else {
            reject(new Error("Image failed to load"));
          }
        };
      });

      const offscreenCanvas = document.createElement("canvas");
      const ctx = offscreenCanvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");

      // Set final output dimensions
      const finalW = Math.max(50, Math.min(3840, targetWidth || 1200));
      const finalH = Math.max(50, Math.min(3840, targetHeight || 800));
      offscreenCanvas.width = finalW;
      offscreenCanvas.height = finalH;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Calculate crop source coordinates in natural image pixels
      const sx = cropBox.x * img.naturalWidth;
      const sy = cropBox.y * img.naturalHeight;
      const sw = cropBox.w * img.naturalWidth;
      const sh = cropBox.h * img.naturalHeight;

      // Handle transformation (Rotation & Flip)
      ctx.save();
      ctx.translate(finalW / 2, finalH / 2);

      if (rotation !== 0) {
        ctx.rotate((rotation * Math.PI) / 180);
      }
      if (flipH || flipV) {
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      }

      ctx.drawImage(
        img,
        sx,
        sy,
        sw,
        sh,
        -finalW / 2,
        -finalH / 2,
        finalW,
        finalH
      );
      ctx.restore();

      // Convert Canvas to Blob & upload to /api/admin/media (0.96 high-fidelity JPEG)
      let blob: Blob | null = null;
      try {
        blob = await new Promise<Blob | null>((resolve) =>
          offscreenCanvas.toBlob((b) => resolve(b), "image/jpeg", 0.96)
        );
      } catch (blobErr) {
        console.warn("Canvas toBlob error:", blobErr);
      }

      if (blob) {
        const safeBaseName = fileName.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_") || "media_asset";
        const uploadFile = new File([blob], `${safeBaseName}_edited.jpg`, { type: "image/jpeg" });

        const formData = new FormData();
        formData.append("file", uploadFile);

        try {
          const res = await fetch("/api/admin/media", {
            method: "POST",
            body: formData,
          });

          const data = await res.json().catch(() => null);
          if (data && data.success && (data.url || data.assets?.[0]?.fileUrl)) {
            const finalUrl = data.url || data.assets[0].fileUrl;
            onSave(finalUrl, {
              width: finalW,
              height: finalH,
              fileName: uploadFile.name,
            });
            onClose();
            return;
          }
        } catch (uploadErr) {
          console.warn("Server upload failed, falling back to dataUrl:", uploadErr);
        }
      }

      // Safe Fallback: return dataURL directly if server storage failed
      try {
        const fallbackDataUrl = offscreenCanvas.toDataURL("image/jpeg", 0.96);
        onSave(fallbackDataUrl, {
          width: finalW,
          height: finalH,
          fileName: fileName || "edited_image.jpg",
        });
        onClose();
      } catch (dataUrlErr) {
        // If canvas is completely tainted, pass through current imageSrc
        onSave(imageSrc, {
          width: finalW,
          height: finalH,
          fileName: fileName || "image.jpg",
        });
        onClose();
      }
    } catch (err: any) {
      console.error("Error cropping/resizing image:", err);
      // Even on outer error, fallback to saving imageSrc
      onSave(imageSrc, {
        width: targetWidth || 1200,
        height: targetHeight || 800,
        fileName: fileName || "image.jpg",
      });
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto font-sans">
      <div className="bg-white rounded-3xl border border-slate-200 max-w-5xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[95vh] animate-in fade-in duration-200">
        {/* Top Header */}
        <div className="px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
              <Crop className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight flex items-center gap-2">
                {title}
                <span className="text-[10px] bg-blue-600/40 text-blue-200 px-2 py-0.5 rounded-full font-mono uppercase">
                  Studio Tool
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                Crop aspect ratios, scale pixels, rotate, and upload directly from your computer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-blue-300" />
              <span>Upload from System</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleSystemFileSelect}
            />
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab & Presets Bar */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab("crop")}
              className={`py-1 px-3 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "crop" ? "bg-black text-white shadow-xs" : "text-slate-600 hover:text-black"
              }`}
            >
              <Crop className="w-3.5 h-3.5" />
              <span>Crop Ratio</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("resize")}
              className={`py-1 px-3 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "resize" ? "bg-black text-white shadow-xs" : "text-slate-600 hover:text-black"
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Resize Resolution</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("presets")}
              className={`py-1 px-3 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "presets" ? "bg-black text-white shadow-xs" : "text-slate-600 hover:text-black"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Quick Presets</span>
            </button>
          </div>

          {/* Quick Info & Dimensions Indicator */}
          {naturalWidth > 0 && (
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span>
                Original: <strong className="font-mono text-slate-900">{naturalWidth} × {naturalHeight} px</strong>
              </span>
              <span>·</span>
              <span>
                Export: <strong className="font-mono text-blue-600 font-bold">{targetWidth} × {targetHeight} px</strong>
              </span>
            </div>
          )}
        </div>

        {/* Sub-toolbar based on Active Tab */}
        <div className="px-6 py-2 bg-slate-100/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          {activeTab === "crop" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-slate-600 mr-1 text-[11px]">Ratios:</span>
              {[
                { id: "free", label: "Freeform" },
                { id: "1:1", label: "1:1 Square (Product Standard)" },
                { id: "4:5", label: "4:5 Portrait (Vedhika / Fashion)" },
                { id: "16:9", label: "16:9 Landscape (Hero Banner / Ads)" },
                { id: "4:3", label: "4:3 Classic" },
                { id: "21:9", label: "21:9 Ultra-Wide Banner" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => applyAspectRatio(opt.id as AspectRatioOption)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    aspectRatio === opt.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {activeTab === "resize" && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-700 text-[11px]">Width:</span>
                <input
                  type="number"
                  min="50"
                  max="4000"
                  value={targetWidth}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs font-mono font-bold bg-white"
                />
                <span className="text-[11px] text-slate-500">px</span>
              </div>

              <button
                type="button"
                onClick={() => setLockAspect(!lockAspect)}
                className={`p-1.5 rounded-lg border cursor-pointer ${
                  lockAspect
                    ? "bg-blue-50 border-blue-300 text-blue-700"
                    : "bg-white border-slate-200 text-slate-400"
                }`}
                title={lockAspect ? "Aspect Ratio Locked" : "Aspect Ratio Unlocked"}
              >
                {lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-700 text-[11px]">Height:</span>
                <input
                  type="number"
                  min="50"
                  max="4000"
                  value={targetHeight}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs font-mono font-bold bg-white"
                />
                <span className="text-[11px] text-slate-500">px</span>
              </div>
            </div>
          )}

          {activeTab === "presets" && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-600 text-[11px]">Popular Sizes:</span>
              <button
                type="button"
                onClick={() => applyPreset(2560, 1080, "21:9")}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-bold hover:bg-blue-50"
              >
                2560 × 1080 (2K Ultra-HD Hero Banner)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(1920, 1080, "16:9")}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-bold hover:bg-blue-50"
              >
                1920 × 1080 (Hero Full HD Banner)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(1200, 675, "16:9")}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-bold hover:bg-blue-50"
              >
                1200 × 675 (Standard Ad Banner)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(1080, 1350, "4:5")}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-bold hover:bg-blue-50"
              >
                1080 × 1350 (Vedhika Boutique Fashion Portrait)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(1000, 1000, "1:1")}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-bold hover:bg-blue-50"
              >
                1000 × 1000 (HD Product Catalog Square)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(800, 800, "1:1")}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-bold hover:bg-blue-50"
              >
                800 × 800 (Compact Web Grid)
              </button>
            </div>
          )}

          {/* Transform Tools (Rotate & Flip) */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="Rotate Left 90°"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="Rotate Right 90°"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setFlipH(!flipH)}
              className={`p-1.5 rounded-lg border cursor-pointer ${
                flipH ? "bg-blue-50 border-blue-300 text-blue-700" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
              title="Flip Horizontal"
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setFlipV(!flipV)}
              className={`p-1.5 rounded-lg border cursor-pointer ${
                flipV ? "bg-blue-50 border-blue-300 text-blue-700" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
              title="Flip Vertical"
            >
              <FlipVertical className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Center Workspace (Canvas / Interactive Crop Area) */}
        <div
          className="flex-1 overflow-auto p-6 bg-slate-900/95 flex items-center justify-center min-h-[380px] select-none"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          {imageSrc ? (
            <div
              ref={containerRef}
              className="relative max-w-full max-h-[60vh] flex items-center justify-center shadow-2xl"
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
            >
              {/* Main Source Image */}
              <img
                ref={imgRef}
                src={imageSrc}
                alt="Source Image"
                onLoad={onImageLoad}
                style={{
                  transform: `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`,
                  maxHeight: "58vh",
                  maxWidth: "100%",
                  objectFit: "contain",
                  display: "block",
                }}
                className="pointer-events-none select-none transition-transform duration-100"
              />

              {/* Darkened Mask Over Whole Image */}
              <div className="absolute inset-0 bg-black/60 pointer-events-none" />

              {/* Draggable Active Crop Box with Clear Viewport */}
              <div
                style={{
                  left: `${cropBox.x * 100}%`,
                  top: `${cropBox.y * 100}%`,
                  width: `${cropBox.w * 100}%`,
                  height: `${cropBox.h * 100}%`,
                }}
                className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] cursor-move transition-none"
                onPointerDown={(e) => handlePointerDown(e, "center")}
              >
                {/* Rule of Thirds Grid Lines */}
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
                  <div className="border-r border-b border-white/60" />
                  <div className="border-r border-b border-white/60" />
                  <div className="border-b border-white/60" />
                  <div className="border-r border-b border-white/60" />
                  <div className="border-r border-b border-white/60" />
                  <div className="border-b border-white/60" />
                  <div className="border-r border-white/60" />
                  <div className="border-r border-white/60" />
                  <div />
                </div>

                {/* Crop Resolution Pill Tag */}
                <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-xs text-white text-[9px] font-mono px-2 py-0.5 rounded shadow pointer-events-none">
                  {Math.round(naturalWidth * cropBox.w)} × {Math.round(naturalHeight * cropBox.h)} px
                </div>

                {/* 8 Drag Handles */}
                {/* Corners */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, "nw")}
                  className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-blue-500 border-2 border-white rounded-full cursor-nwse-resize shadow-md"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, "ne")}
                  className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-blue-500 border-2 border-white rounded-full cursor-nesw-resize shadow-md"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, "se")}
                  className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-blue-500 border-2 border-white rounded-full cursor-nwse-resize shadow-md"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, "sw")}
                  className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-blue-500 border-2 border-white rounded-full cursor-nesw-resize shadow-md"
                />

                {/* Edges */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, "n")}
                  className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-2 bg-blue-500 border border-white rounded-full cursor-ns-resize shadow-md"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, "s")}
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-2 bg-blue-500 border border-white rounded-full cursor-ns-resize shadow-md"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, "w")}
                  className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-6 bg-blue-500 border border-white rounded-full cursor-ew-resize shadow-md"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, "e")}
                  className="absolute -right-1 top-1/2 -translate-y-1/2 w-2 h-6 bg-blue-500 border border-white rounded-full cursor-ew-resize shadow-md"
                />
              </div>
            </div>
          ) : (
            /* Empty State: Prompt user to choose file from computer */
            <div
              onClick={() => fileInputRef.current?.click()}
              className="max-w-md p-8 border-2 border-dashed border-slate-700 hover:border-blue-500 bg-slate-800/50 hover:bg-slate-800/80 rounded-3xl text-center space-y-3 cursor-pointer transition group"
            >
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-400/20 text-blue-400 flex items-center justify-center mx-auto group-hover:scale-105 transition-transform">
                <Upload className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-extrabold text-white">Choose Image from Your Computer</h4>
              <p className="text-xs text-slate-400">
                Drag and drop any ad banner or product photo here, or click to browse files from your system.
              </p>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md inline-flex items-center gap-2"
              >
                <ImageIcon className="w-4 h-4" />
                Select from System
              </button>
            </div>
          )}
        </div>

        {/* Bottom Actions Bar */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-bold text-slate-800">Target Output:</span>
            <span className="font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-slate-700 font-bold">
              {targetWidth} × {targetHeight} px ({aspectRatio.toUpperCase()})
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyAndSave}
              disabled={!imageSrc || isProcessing}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing & Uploading...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Crop, Resize & Apply Image</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
