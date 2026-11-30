"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  FolderTree,
  Plus,
  Search,
  Filter,
  Layers,
  Sparkles,
  Edit2,
  Trash2,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  X,
  Sliders,
  Upload,
  Crop,
  Loader2,
  AlertTriangle,
  Image as ImageIcon,
} from "lucide-react";
import ImageCropResizeModal from "@/components/admin/image-crop-resize-modal";

interface Collection {
  id: string;
  name: string;
  title?: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  imageUrl?: string;
  _count?: { products: number };
  productCount?: number;
  sortOrder?: number;
  isActive?: boolean;
}

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  // System Upload & Crop State
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropperTargetUrl, setCropperTargetUrl] = useState<string>("");
  const [isUploadingFromSystem, setIsUploadingFromSystem] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchCollections = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();
      if (data.success && Array.isArray(data.categories)) {
        setCollections(data.categories);
      }
    } catch (err: any) {
      showToast("error", "Failed to load collections");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCollections();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setImageUrl("https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80");
    setIsModalOpen(true);
  };

  const openEditModal = (col: Collection) => {
    setEditingId(col.id);
    setName(col.name || col.title || "");
    setSlug(col.slug || "");
    setDescription(col.description || "");
    setImageUrl(col.image || col.imageUrl || "");
    setIsModalOpen(true);
  };

  // Direct System Upload
  const handleSystemFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingFromSystem(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.success && (data.url || data.assets?.[0]?.fileUrl)) {
        const uploadedUrl = data.url || data.assets[0].fileUrl;
        setImageUrl(uploadedUrl);
        showToast("success", "Collection image uploaded from system.");
      } else {
        showToast("error", data.error || "Failed to upload file.");
      }
    } catch {
      showToast("error", "Network error uploading file.");
    } finally {
      setIsUploadingFromSystem(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleOpenCropper = (target?: string) => {
    setCropperTargetUrl(target || imageUrl);
    setIsCropperOpen(true);
  };

  const handleCropperSave = (processedUrl: string) => {
    setImageUrl(processedUrl);
    showToast("success", "Collection image cropped and updated.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("error", "Collection name is required");
      return;
    }

    setSaving(true);
    const cleanSlug =
      slug.trim() ||
      name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

    try {
      if (editingId) {
        // Update existing category / collection
        const res = await fetch("/api/admin/categories", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingId,
            name: name.trim(),
            slug: cleanSlug,
            description: description.trim(),
            image: imageUrl.trim(),
          }),
        });
        const data = await res.json();
        if (data.success) {
          showToast("success", "Collection updated successfully!");
          setIsModalOpen(false);
          fetchCollections();
        } else {
          showToast("error", data.error || "Failed to update collection");
        }
      } else {
        // Create new category / collection
        const res = await fetch("/api/admin/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            slug: cleanSlug,
            description: description.trim(),
            image: imageUrl.trim(),
          }),
        });
        const data = await res.json();
        if (data.success) {
          showToast("success", "New collection created and synced with storefront!");
          setIsModalOpen(false);
          fetchCollections();
        } else {
          showToast("error", data.error || "Failed to create collection");
        }
      }
    } catch (err: any) {
      showToast("error", "Network error while saving collection");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, colTitle: string) => {
    if (!confirm(`Are you sure you want to delete collection "${colTitle}"?`)) return;

    try {
      const res = await fetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        showToast("success", `Collection "${colTitle}" deleted`);
        setCollections(collections.filter((c) => c.id !== id));
      } else {
        showToast("error", data.error || "Failed to delete collection");
      }
    } catch {
      showToast("error", "Error deleting collection");
    }
  };

  const filtered = collections.filter(
    (c) =>
      (c.name || c.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 font-sans">
      {/* Toast */}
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

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/admin/products" className="text-xs font-semibold text-slate-500 hover:text-slate-800">
              Products
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-700">Collections &amp; Categories</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0A192F] tracking-tight mt-1 flex items-center gap-2.5">
            <FolderTree className="w-6 h-6 text-purple-600" />
            Product Collections &amp; Categories
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Group products into collections and categories. Fully synchronized with your homepage showcase, category filters, and footer links.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Create Collection</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search collections by name, slug or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>
        <div className="text-xs font-bold text-slate-500">
          Active Collections: <span className="text-slate-900">{filtered.length}</span>
        </div>
      </div>

      {/* Grid of Collection Cards */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-600" />
          Loading collections from catalog...
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200 text-xs space-y-2">
          <p className="font-bold text-slate-700">No collections found.</p>
          <p className="text-[11px]">Click &quot;Create Collection&quot; above to add your first product collection.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((col) => {
            const count = col._count?.products ?? col.productCount ?? 0;
            const img = col.image || col.imageUrl || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80";

            return (
              <div
                key={col.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col group"
              >
                {/* Visual Thumbnail */}
                <div className="h-44 w-full bg-slate-100 relative overflow-hidden">
                  <img
                    src={img}
                    alt={col.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/90 text-slate-900 backdrop-blur-xs">
                    {count} Products
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(col.id);
                      setName(col.name);
                      setSlug(col.slug);
                      setDescription(col.description || "");
                      setImageUrl(img);
                      handleOpenCropper(img);
                    }}
                    className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-black/60 hover:bg-black/90 text-white text-[10px] font-bold flex items-center gap-1 backdrop-blur-xs transition cursor-pointer"
                    title="Crop & Resize Banner Image"
                  >
                    <Crop className="w-3 h-3" />
                    <span>Crop</span>
                  </button>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h3 className="font-extrabold text-base leading-tight drop-shadow-sm">{col.name}</h3>
                    <span className="text-[11px] font-mono opacity-80 block truncate">/shop?category={col.slug}</span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-xs">
                  <p className="text-slate-500 text-[11px] line-clamp-2 leading-relaxed">
                    {col.description || "Collection available on storefront with live catalog synchronization."}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <Link
                      href={`/shop?category=${encodeURIComponent(col.slug)}`}
                      target="_blank"
                      className="text-[11px] font-bold text-purple-600 hover:text-purple-800 inline-flex items-center gap-1"
                    >
                      <span>View on Storefront</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(col)}
                        className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition cursor-pointer"
                        title="Edit Collection"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(col.id, col.name)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Delete Collection"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <FolderTree className="w-5 h-5 text-purple-600" />
                <span>{editingId ? "Edit Collection" : "Create New Collection"}</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Collection Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wedding Sarees, Designer Kurtis, Aithrithi Lite"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingId && !slug) {
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, ""));
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Category Slug URL *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. wedding-sarees"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Accessible on storefront via /shop?category={slug || "slug"}
                </span>
              </div>

              {/* Image with System Upload & Crop / Resize */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-700 font-bold">Collection Banner Image</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingFromSystem}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] border border-purple-200 cursor-pointer"
                    >
                      {isUploadingFromSystem ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                      <span>Upload from PC</span>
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

                {imageUrl && (
                  <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-900 aspect-video group">
                    <img src={imageUrl} alt="Collection Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenCropper()}
                        className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-md hover:bg-slate-100 cursor-pointer"
                      >
                        <Crop className="w-3.5 h-3.5 text-blue-600" />
                        <span>Crop / Resize</span>
                      </button>
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  placeholder="Image URL or upload from system above"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief description of this collection..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-bold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Update Collection" : "Create Collection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Cropper Modal */}
      <ImageCropResizeModal
        isOpen={isCropperOpen}
        initialImageUrl={cropperTargetUrl}
        title="Collection Image Studio · Crop & Resize"
        defaultAspect="16:9"
        onClose={() => setIsCropperOpen(false)}
        onSave={handleCropperSave}
      />
    </div>
  );
}
