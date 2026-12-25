"use client";

import { useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Edit2,
  Search,
  CheckCircle2,
  AlertTriangle,
  X,
  ExternalLink,
  Eye,
  Layers,
  Sparkles,
  Upload,
  Crop,
  RotateCw,
  Loader2,
  Sliders,
} from "lucide-react";
const ImageCropResizeModal = dynamic(
  () => import("@/components/admin/image-crop-resize-modal"),
  { ssr: false }
);
import { HeroPngTitleEditor } from "@/components/admin/hero-png-title-editor";
import {
  DEFAULT_DESKTOP_HERO_TITLE_CONFIG,
  DEFAULT_MOBILE_HERO_TITLE_CONFIG,
  HeroViewportTitleConfig,
} from "@/lib/hero-title";

interface AdBanner {
  id: string;
  title: string;
  link: string;
  description?: string;
  imageUrl: string;
  mobileImageUrl?: string;
  titleImageUrl?: string;
  desktopTitleConfig?: HeroViewportTitleConfig;
  mobileTitleConfig?: HeroViewportTitleConfig;
  titleShadow?: boolean;
  position: string;
  isActive: boolean;
}

export default function AdsAdminPage() {
  const [ads, setAds] = useState<AdBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdBanner | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // System Upload & Crop/Resize State
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropperTargetUrl, setCropperTargetUrl] = useState<string>("");
  const [cropperTargetField, setCropperTargetField] = useState<"imageUrl" | "mobileImageUrl">("imageUrl");
  const [isUploadingFromSystem, setIsUploadingFromSystem] = useState(false);
  const [isUploadingMobileFromSystem, setIsUploadingMobileFromSystem] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileFileInputRef = useRef<HTMLInputElement>(null);

  const [formState, setFormState] = useState<{
    title: string;
    link: string;
    description: string;
    imageUrl: string;
    mobileImageUrl: string;
    titleImageUrl: string;
    desktopTitleConfig: HeroViewportTitleConfig;
    mobileTitleConfig: HeroViewportTitleConfig;
    titleShadow: boolean;
    position: string;
    isActive: boolean;
  }>({
    title: "",
    link: "/shop",
    description: "",
    imageUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2400&q=95",
    mobileImageUrl: "",
    titleImageUrl: "",
    desktopTitleConfig: DEFAULT_DESKTOP_HERO_TITLE_CONFIG,
    mobileTitleConfig: DEFAULT_MOBILE_HERO_TITLE_CONFIG,
    titleShadow: true,
    position: "HERO_BANNER",
    isActive: true,
  });

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAds = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ads");
      const data = await res.json();
      if (data.success) {
        setAds(data.ads || []);
      }
    } catch (e: any) {
      showToast("error", "Failed to load advertising banners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAds();
  }, []);

  const openAddModal = () => {
    setEditingItem(null);
    setFormState({
      title: "",
      link: "/shop",
      description: "",
      imageUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2400&q=95",
      mobileImageUrl: "",
      titleImageUrl: "",
      desktopTitleConfig: DEFAULT_DESKTOP_HERO_TITLE_CONFIG,
      mobileTitleConfig: DEFAULT_MOBILE_HERO_TITLE_CONFIG,
      titleShadow: true,
      position: "HERO_BANNER",
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: AdBanner) => {
    setEditingItem(item);
    setFormState({
      title: item.title || "",
      link: item.link || "/shop",
      description: item.description || "",
      imageUrl: item.imageUrl,
      mobileImageUrl: item.mobileImageUrl || "",
      titleImageUrl: item.titleImageUrl || "",
      desktopTitleConfig: item.desktopTitleConfig || DEFAULT_DESKTOP_HERO_TITLE_CONFIG,
      mobileTitleConfig: item.mobileTitleConfig || DEFAULT_MOBILE_HERO_TITLE_CONFIG,
      titleShadow: item.titleShadow !== false,
      position: item.position || "HERO_BANNER",
      isActive: Boolean(item.isActive),
    });
    setIsModalOpen(true);
  };

  // Helper to compress only oversized system images (>3.5MB) in-browser while keeping up to 2560px crisp HD quality
  const compressImageForWeb = async (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 2560;
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(img, 0, 0, width, height);
            canvas.toBlob(
              (blob) => resolve(blob || file),
              "image/jpeg",
              0.95
            );
          } else {
            resolve(file);
          }
        };
        img.onerror = () => resolve(file);
        img.src = e.target?.result as string;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  };

  // Direct file upload from system
  const handleSystemFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingFromSystem(true);
    try {
      // 1. Immediate client preview
      const localPreviewUrl = URL.createObjectURL(file);
      setFormState((prev) => ({ ...prev, imageUrl: localPreviewUrl }));

      // 2. Preserve PNG transparency and original uncompressed quality under 3.5MB
      const isPng = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
      const shouldCompress = !isPng && file.size > 3.5 * 1024 * 1024;
      const uploadBlob = shouldCompress ? await compressImageForWeb(file) : file;
      const uploadFile = shouldCompress
        ? new File([uploadBlob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", { type: "image/jpeg" })
        : file;

      const formData = new FormData();
      formData.append("file", uploadFile);

      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => null);
      if (data && data.success && (data.url || data.assets?.[0]?.fileUrl)) {
        const uploadedUrl = data.url || data.assets[0].fileUrl;
        setFormState((prev) => ({ ...prev, imageUrl: uploadedUrl }));
        showToast("success", "Ad image uploaded from system successfully!");
      } else {
        // Fallback to client-side data URL so the user is never blocked
        const reader = new FileReader();
        reader.onload = (rev) => {
          if (typeof rev.target?.result === "string") {
            setFormState((prev) => ({ ...prev, imageUrl: rev.target!.result as string }));
            showToast("success", "Ad image loaded from system ready to save!");
          }
        };
        reader.readAsDataURL(uploadBlob);
      }
    } catch (err: any) {
      try {
        const reader = new FileReader();
        reader.onload = (rev) => {
          if (typeof rev.target?.result === "string") {
            setFormState((prev) => ({ ...prev, imageUrl: rev.target!.result as string }));
            showToast("success", "Ad image loaded from system!");
          }
        };
        reader.readAsDataURL(file);
      } catch {
        showToast("error", "Error loading image from system.");
      }
    } finally {
      setIsUploadingFromSystem(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Direct mobile file upload from system
  const handleMobileSystemFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingMobileFromSystem(true);
    try {
      const localPreviewUrl = URL.createObjectURL(file);
      setFormState((prev) => ({ ...prev, mobileImageUrl: localPreviewUrl }));

      const isPng = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
      const shouldCompress = !isPng && file.size > 3.5 * 1024 * 1024;
      const uploadBlob = shouldCompress ? await compressImageForWeb(file) : file;
      const uploadFile = shouldCompress
        ? new File([uploadBlob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", { type: "image/jpeg" })
        : file;

      const formData = new FormData();
      formData.append("file", uploadFile);

      const res = await fetch("/api/admin/media", { method: "POST", body: formData });
      const data = await res.json().catch(() => null);
      if (data && data.success && (data.url || data.assets?.[0]?.fileUrl)) {
        const uploadedUrl = data.url || data.assets[0].fileUrl;
        setFormState((prev) => ({ ...prev, mobileImageUrl: uploadedUrl }));
        showToast("success", "Mobile hero background uploaded!");
      }
    } catch {
      showToast("error", "Error uploading mobile background image.");
    } finally {
      setIsUploadingMobileFromSystem(false);
      if (mobileFileInputRef.current) mobileFileInputRef.current.value = "";
    }
  };

  // Open Image Studio Cropper & Resizer
  const handleOpenCropper = (
    urlToEdit?: string,
    targetField: "imageUrl" | "mobileImageUrl" = "imageUrl"
  ) => {
    setCropperTargetField(targetField);
    setCropperTargetUrl(
      urlToEdit || (targetField === "mobileImageUrl" ? formState.mobileImageUrl : formState.imageUrl)
    );
    setIsCropperOpen(true);
  };

  const handleCropperSave = (processedUrl: string) => {
    setFormState((prev) => ({ ...prev, [cropperTargetField]: processedUrl }));
    showToast("success", "Ad image cropped, resized and updated successfully!");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.imageUrl.trim()) {
      showToast("error", "Banner image is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formState,
        id: editingItem?.id,
      };

      const res = await fetch("/api/admin/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (data && data.success) {
        showToast("success", editingItem ? "Banner updated" : "New promotional banner created");
        setIsModalOpen(false);
        loadAds();
      } else {
        showToast("error", data?.error || "Failed to save banner");
      }
    } catch (err: any) {
      showToast("error", err?.message || "Failed to save banner");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete banner "${title}"?`)) return;

    try {
      const res = await fetch(`/api/admin/ads?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (data && data.success) {
        showToast("success", `Banner "${title}" removed`);
        setAds(ads.filter((a) => a.id !== id));
      } else {
        showToast("error", data?.error || "Failed to delete banner");
      }
    } catch (e: any) {
      showToast("error", "Error deleting banner");
    }
  };

  const filteredAds = ads.filter(
    (a) =>
      (a.title || "").toLowerCase().includes(search.toLowerCase()) ||
      (a.description || "").toLowerCase().includes(search.toLowerCase()) ||
      (a.position || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold animate-in fade-in slide-in-from-top-2 border ${
            toast.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          {toast.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
          {toast.text}
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Marketing & Merchandising</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-purple-600" />
            Ads & Promotional Banners
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage high-conversion advertising banners, hero promotional slides, and crop/resize creatives directly from your system.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Create Banner Ad</span>
        </button>
      </div>

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search banners by title, description or position..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
          />
        </div>
        <div className="text-xs font-bold text-slate-500 self-end sm:self-auto">
          Active Banners: <span className="text-slate-900">{filteredAds.length}</span>
        </div>
      </div>

      {/* Banners Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4 w-12">#</th>
                <th className="py-3 px-4">Banner Creative</th>
                <th className="py-3 px-4">Campaign Title</th>
                <th className="py-3 px-4">Position</th>
                <th className="py-3 px-4">Target Link</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-semibold">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-purple-600" />
                    Loading banner ads...
                  </td>
                </tr>
              ) : filteredAds.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-semibold">
                    No banners found matching &quot;{search}&quot;.
                  </td>
                </tr>
              ) : (
                filteredAds.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">{index + 1}</td>
                    <td className="py-3.5 px-4">
                      <div className="w-24 h-14 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 relative shrink-0 group">
                        <img
                          src={item.imageUrl}
                          alt={item.title || "Promotional Banner"}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            handleOpenCropper(item.imageUrl);
                          }}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-bold gap-1 cursor-pointer"
                          title="Crop & Resize Banner"
                        >
                          <Crop className="w-3.5 h-3.5" />
                          <span>Crop</span>
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">
                        {item.title ? item.title : <span className="text-slate-400 italic font-normal">Untitled Banner</span>}
                      </div>
                      {item.description && (
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">{item.description}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-slate-100 text-slate-700 border border-slate-200">
                        {item.position}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-purple-600 truncate max-w-xs">
                      {item.link}
                    </td>
                    <td className="py-3.5 px-4">
                      {item.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold text-[10px] bg-slate-100 text-slate-500">
                          Paused
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition cursor-pointer"
                          title="Edit Banner"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.title || "Untitled Banner")}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                          title="Delete Banner"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`bg-white rounded-3xl border border-slate-200 ${
              formState.position === "HERO_BANNER" ? "max-w-2xl" : "max-w-lg"
            } w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]`}
          >
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h3 className="font-extrabold text-sm tracking-tight">
                  {editingItem ? "Edit Banner Ad" : "Create New Banner Ad"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Campaign / Banner Title <span className="text-slate-400 font-normal normal-case">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Festive Exclusive Collection 2026 (optional)"
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                />
              </div>

              {/* Banner Image with Direct System Upload & Crop / Resize (Desktop) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    {formState.position === "HERO_BANNER" ? "Desktop Hero Background *" : "Banner Creative Image *"}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingFromSystem}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] border border-purple-200 cursor-pointer"
                    >
                      {isUploadingFromSystem ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Upload className="w-3 h-3" />
                      )}
                      <span>Upload from System</span>
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      className="hidden"
                      onChange={handleSystemFileUpload}
                    />

                    <button
                      type="button"
                      onClick={() => handleOpenCropper()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] border border-blue-200 cursor-pointer"
                    >
                      <Crop className="w-3 h-3" />
                      <span>Crop &amp; Resize</span>
                    </button>
                  </div>
                </div>

                {/* Banner Visual Preview Box */}
                {formState.imageUrl && (
                  <div className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-900 group aspect-[16/7]">
                    <img
                      src={formState.imageUrl}
                      alt="Banner Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenCropper()}
                        className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-md hover:bg-slate-100 cursor-pointer"
                      >
                        <Crop className="w-3.5 h-3.5 text-blue-600" />
                        <span>Crop / Resize Image</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-md hover:bg-purple-700 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Change from Computer</span>
                      </button>
                    </div>
                  </div>
                )}

                <input
                  type="url"
                  required
                  placeholder="https://... or upload from system above"
                  value={formState.imageUrl}
                  onChange={(e) => setFormState({ ...formState, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                />
              </div>

              {formState.position === "HERO_BANNER" && (
                <div className="space-y-2 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Mobile Hero Background (Portrait UI · Optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => mobileFileInputRef.current?.click()}
                        disabled={isUploadingMobileFromSystem}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] border border-purple-200 cursor-pointer"
                      >
                        {isUploadingMobileFromSystem ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Upload className="w-3 h-3" />
                        )}
                        <span>Upload Mobile</span>
                      </button>
                      <input
                        type="file"
                        ref={mobileFileInputRef}
                        accept="image/*"
                        className="hidden"
                        onChange={handleMobileSystemFileUpload}
                      />

                      {formState.mobileImageUrl && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenCropper(formState.mobileImageUrl, "mobileImageUrl")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] border border-blue-200 cursor-pointer"
                          >
                            <Crop className="w-3 h-3" />
                            <span>Crop</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormState({ ...formState, mobileImageUrl: "" })}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {formState.mobileImageUrl && (
                    <div className="w-28 aspect-[4/5] rounded-xl border border-slate-200 overflow-hidden bg-slate-900">
                      <img
                        src={formState.mobileImageUrl}
                        alt="Mobile Hero Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Optional separate mobile hero URL (defaults to Desktop image if blank)"
                    value={formState.mobileImageUrl}
                    onChange={(e) => setFormState({ ...formState, mobileImageUrl: e.target.value })}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                  />
                </div>
              )}

              {formState.position === "HERO_BANNER" && (
                <HeroPngTitleEditor
                  desktopBgUrl={formState.imageUrl}
                  mobileBgUrl={formState.mobileImageUrl}
                  titleImageUrl={formState.titleImageUrl}
                  desktopConfig={formState.desktopTitleConfig}
                  mobileConfig={formState.mobileTitleConfig}
                  titleShadow={formState.titleShadow}
                  onChange={(patch) => setFormState((prev) => ({ ...prev, ...patch }))}
                />
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Display Position
                  </label>
                  <select
                    value={formState.position}
                    onChange={(e) => setFormState({ ...formState, position: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                  >
                    <option value="HERO_BANNER">Hero Carousel / Banner</option>
                    <option value="PROMO_MIDDLE">Mid-Page Promotional Grid</option>
                    <option value="FOOTER_SPOTLIGHT">Footer Spotlight Card</option>
                    <option value="POPUP_MODAL">Announcement Modal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Destination URL
                  </label>
                  <input
                    type="text"
                    placeholder="/shop or /products/item"
                    value={formState.link}
                    onChange={(e) => setFormState({ ...formState, link: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Engaging Caption / Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Short engaging caption displayed on top or below the banner..."
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                />
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">Banner Visibility</div>
                  <div className="text-[11px] text-slate-500">
                    Turn off to temporarily hide this ad banner from shoppers without deleting it.
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isActive}
                    onChange={(e) => setFormState({ ...formState, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
                >
                  {saving ? "Saving..." : editingItem ? "Update Banner" : "Publish Banner Ad"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global Image Studio Modal for Cropping and Resizing */}
      {isCropperOpen && (
        <ImageCropResizeModal
          isOpen={isCropperOpen}
          initialImageUrl={cropperTargetUrl}
          title={
            cropperTargetField === "mobileImageUrl"
              ? "Mobile Hero Studio · Crop & Resize"
              : "Desktop Ad Banner Studio · Crop & Resize"
          }
          defaultAspect={cropperTargetField === "mobileImageUrl" ? "4:5" : "16:9"}
          onClose={() => setIsCropperOpen(false)}
          onSave={handleCropperSave}
        />
      )}
    </div>
  );
}
