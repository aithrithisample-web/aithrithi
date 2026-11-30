"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Menu,
  Plus,
  Trash2,
  Edit2,
  ArrowRight,
  ExternalLink,
  GripVertical,
  CheckCircle2,
  X,
  FileText,
  Save,
  ArrowUp,
  ArrowDown,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Compass,
} from "lucide-react";

interface MenuItem {
  id: string;
  label: string;
  url: string;
  badge?: string;
}

interface MenuSection {
  id: string;
  name: string;
  handle: string;
  items: MenuItem[];
}

const DEFAULT_MENUS: MenuSection[] = [
  {
    id: "menu_main",
    name: "Main Header Navigation",
    handle: "main-menu",
    items: [
      { id: "m1", label: "Home", url: "/" },
      { id: "m2", label: "Sarees", url: "/shop?category=sarees" },
      { id: "m3", label: "Kurtis", url: "/shop?category=kurtis" },
      { id: "m4", label: "Aithrithi Lite", url: "/shop?category=aithrithi-lite" },
      { id: "m5", label: "Kanjivaram", url: "/shop?category=kanjivaram" },
      { id: "m6", label: "Collections", url: "/shop" },
      { id: "m7", label: "New Arrivals", url: "/shop?featured=true" },
      { id: "m8", label: "About Us", url: "/about" },
    ],
  },
  {
    id: "menu_footer",
    name: "Footer Navigation Links",
    handle: "footer-menu",
    items: [
      { id: "f1", label: "About Our Brand", url: "/about" },
      { id: "f2", label: "Contact Us & Atelier", url: "/contact" },
      { id: "f3", label: "Track Consignment", url: "/track" },
      { id: "f4", label: "Shipping Policy", url: "/shipping-policy" },
      { id: "f5", label: "Returns & Exchanges", url: "/return-policy" },
      { id: "f6", label: "Privacy Policy", url: "/privacy-policy" },
      { id: "f7", label: "Terms of Service", url: "/terms" },
      { id: "f8", label: "Disclaimer", url: "/disclaimer" },
    ],
  },
];

export default function NavigationMenusPage() {
  const [menus, setMenus] = useState<MenuSection[]>(DEFAULT_MENUS);
  const [selectedMenuId, setSelectedMenuId] = useState<string>("menu_main");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemLabel, setItemLabel] = useState("");
  const [itemUrl, setItemUrl] = useState("");
  const [itemBadge, setItemBadge] = useState("");

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const selectedMenu = menus.find((m) => m.id === selectedMenuId) || menus[0];

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/menus");
      const data = await res.json();
      if (data.success && Array.isArray(data.menus) && data.menus.length > 0) {
        setMenus(data.menus);
      }
    } catch (err: any) {
      console.error("Failed to load menus:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  const openAddModal = () => {
    setEditingItemId(null);
    setItemLabel("");
    setItemUrl("");
    setItemBadge("");
    setIsModalOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItemId(item.id);
    setItemLabel(item.label);
    setItemUrl(item.url);
    setItemBadge(item.badge || "");
    setIsModalOpen(true);
  };

  const handleSaveModalItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemLabel.trim() || !itemUrl.trim()) {
      showToast("error", "Display label and destination URL are required");
      return;
    }

    if (editingItemId) {
      // Update existing item
      const updatedItems = selectedMenu.items.map((it) =>
        it.id === editingItemId
          ? { ...it, label: itemLabel.trim(), url: itemUrl.trim(), badge: itemBadge.trim() || undefined }
          : it
      );
      setMenus(menus.map((m) => (m.id === selectedMenu.id ? { ...m, items: updatedItems } : m)));
      showToast("success", "Menu link updated");
    } else {
      // Add new item
      const newItem: MenuItem = {
        id: `item_${Date.now()}`,
        label: itemLabel.trim(),
        url: itemUrl.trim(),
        badge: itemBadge.trim() || undefined,
      };
      setMenus(menus.map((m) => (m.id === selectedMenu.id ? { ...m, items: [...m.items, newItem] } : m)));
      showToast("success", "New link added to menu");
    }

    setIsModalOpen(false);
  };

  const handleDeleteItem = (itemId: string) => {
    const updatedItems = selectedMenu.items.filter((it) => it.id !== itemId);
    setMenus(menus.map((m) => (m.id === selectedMenu.id ? { ...m, items: updatedItems } : m)));
    showToast("success", "Link removed from menu");
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const newItems = [...selectedMenu.items];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;

    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;

    setMenus(menus.map((m) => (m.id === selectedMenu.id ? { ...m, items: newItems } : m)));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const headerSection = menus.find((m) => m.id === "menu_main");
      const footerSection = menus.find((m) => m.id === "menu_footer");

      const res = await fetch("/api/admin/menus", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headerMenu: headerSection?.items || [],
          footerMenu: footerSection?.items || [],
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast("success", "Navigation & footer menus saved and synchronized with storefront!");
      } else {
        showToast("error", data.error || "Failed to save menus");
      }
    } catch (err: any) {
      showToast("error", "Network error saving navigation menus");
    } finally {
      setSaving(false);
    }
  };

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

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Storefront Content</span>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-700">Navigation &amp; Footer Menus</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0A192F] tracking-tight mt-1 flex items-center gap-2.5">
            <Menu className="w-6 h-6 text-blue-600" />
            Navigation &amp; Footer Menus Editor
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize header navigation buttons, mobile drawer links, and footer links with live storefront synchronization.
          </p>
        </div>

        <button
          onClick={handleSaveAll}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? "Saving Changes..." : "Save & Sync Menus"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: Menu Switcher */}
        <div className="md:col-span-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block px-2 pb-1">
            Store Navigation Sections
          </span>
          {menus.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMenuId(m.id)}
              className={`w-full text-left p-3.5 rounded-xl transition-all flex items-center justify-between cursor-pointer ${
                selectedMenu.id === m.id
                  ? "bg-[#0A192F] text-white font-bold shadow-xs"
                  : "text-slate-700 hover:bg-slate-50 font-semibold"
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs">
                <Compass className="w-4 h-4 opacity-75" />
                <span>{m.name}</span>
              </div>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                  selectedMenu.id === m.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {m.items.length} links
              </span>
            </button>
          ))}

          <div className="pt-4 border-t border-slate-100 p-2 space-y-2">
            <h4 className="text-[11px] font-bold text-slate-800">Quick Destination Suggestions:</h4>
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              {["/shop", "/shop?category=sarees", "/shop?category=kurtis", "/shop?featured=true", "/about", "/contact", "/track"].map((path) => (
                <button
                  key={path}
                  type="button"
                  onClick={() => {
                    setItemUrl(path);
                    setItemLabel(path.replace("/shop?category=", "").replace("/shop?", "").replace("/", "").toUpperCase() || "HOME");
                    setIsModalOpen(true);
                  }}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-blue-50 text-slate-600 font-mono hover:text-blue-700 transition"
                >
                  {path}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Items Editor */}
        <div className="md:col-span-8 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">{selectedMenu.name}</h2>
              <span className="text-[11px] font-mono text-slate-400">Section Handle: {selectedMenu.handle}</span>
            </div>
            <button
              onClick={openAddModal}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Link</span>
            </button>
          </div>

          {/* Links List */}
          {selectedMenu.items.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No links in this menu. Click &quot;Add Link&quot; above to add buttons to your storefront.
            </div>
          ) : (
            <div className="space-y-2">
              {selectedMenu.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all text-xs group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-slate-300 font-mono text-[11px] w-5 text-center font-bold">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-xs">{item.label}</span>
                        {item.badge && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-blue-600 font-mono block mt-0.5">{item.url}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {/* Move Up / Down */}
                    <button
                      type="button"
                      onClick={() => handleMove(idx, "up")}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, "down")}
                      disabled={idx === selectedMenu.items.length - 1}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    {/* Edit */}
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                      title="Edit Link"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Remove Link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleSaveAll}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-sm transition cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? "Saving Changes..." : "Save & Sync Menus"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ADD / EDIT ITEM MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Menu className="w-5 h-5 text-blue-600" />
                <span>{editingItemId ? "Edit Menu Link" : "Add Menu Link"}</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModalItem} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Display Label *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sarees, Bridal Silk, New Arrivals"
                  value={itemLabel}
                  onChange={(e) => setItemLabel(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Destination URL / Path *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. /shop, /shop?category=sarees, /about"
                  value={itemUrl}
                  onChange={(e) => setItemUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Badge Tag (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. NEW, HOT, SILKS, FESTIVE"
                  value={itemBadge}
                  onChange={(e) => setItemBadge(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer shadow-sm"
                >
                  {editingItemId ? "Save Link" : "Add Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
