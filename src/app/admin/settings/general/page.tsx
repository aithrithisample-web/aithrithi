"use client";

import { useEffect, useState, useRef } from "react";
import {
  Building2,
  Upload,
  Globe,
  FileText,
  Save,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Eye,
  Instagram,
  MessageCircle,
  Power,
  ShieldAlert,
} from "lucide-react";

export default function GeneralSettingsAdminPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);

  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const faviconFileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    brandName: "",
    logoUrl: "",
    faviconUrl: "",
    companyAddress: "",
    companyCity: "",
    companyState: "",
    companyPostalCode: "",
    companyCountry: "India",
    supportEmail: "",
    supportPhone: "",
    whatsappNumber: "+91 94965 90984",
    instagramUrl: "",
    taxId: "",
    footerText: "",
    isStorefrontActive: true,
    maintenanceHeadline: "We'll Be Back Shortly",
    maintenanceMessage: "Our online boutique is currently undergoing scheduled platform upgrades and catalog synchronization to bring you an elevated shopping experience.",
  });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings/general");
      const data = await res.json();
      if (data.success && data.settings) {
        setFormData({
          brandName: data.settings.brandName || "",
          logoUrl: data.settings.logoUrl || "",
          faviconUrl: data.settings.faviconUrl || "",
          companyAddress: data.settings.companyAddress || "",
          companyCity: data.settings.companyCity || "",
          companyState: data.settings.companyState || "",
          companyPostalCode: data.settings.companyPostalCode || "",
          companyCountry: data.settings.companyCountry || "India",
          supportEmail: data.settings.supportEmail || "",
          supportPhone: data.settings.supportPhone || "",
          whatsappNumber: data.settings.whatsappNumber || data.settings.supportPhone || "+91 94965 90984",
          instagramUrl: data.settings.instagramUrl || "",
          taxId: data.settings.taxId || "",
          footerText: data.settings.footerText || "",
          isStorefrontActive: data.settings.isStorefrontActive !== false,
          maintenanceHeadline: data.settings.maintenanceHeadline || "We'll Be Back Shortly",
          maintenanceMessage: data.settings.maintenanceMessage || "Our online boutique is currently undergoing scheduled platform upgrades and catalog synchronization to bring you an elevated shopping experience.",
        });
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleFileUpload = async (
    file: File,
    targetKey: "logoUrl" | "faviconUrl",
    setLoadingState: (loading: boolean) => void
  ) => {
    if (!file) return;
    setLoadingState(true);
    try {
      const data = new FormData();
      data.append("file", file);

      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: data,
      });
      const result = await res.json();
      if (result.success && result.url) {
        setFormData((prev) => ({ ...prev, [targetKey]: result.url }));
      } else {
        alert(result.error || "File upload failed.");
      }
    } catch (e: any) {
      alert("Upload failed: " + e.message);
    } finally {
      setLoadingState(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings/general", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await res.json();
      if (result.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3500);
      } else {
        alert(result.error || "Failed to save settings.");
      }
    } catch (err: any) {
      alert("Error saving settings: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <span className="text-xs font-semibold text-slate-500">Loading store configuration...</span>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6 md:p-8 max-w-6xl mx-auto space-y-8 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800">
              Merchant Settings
            </span>
            <span className="text-xs text-slate-400">Â· Global Identity</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A192F] tracking-tight mt-1">
            General & Branding Settings
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure your site logo, favicon, official company contact details, and tax ID.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500" />
            View Storefront <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : saveSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Saving Changes..." : saveSuccess ? "Saved Successfully!" : "Save All Settings"}
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-3 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>Branding and company settings have been deployed live to the storefront, invoice engine, and shipping labels!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        {/* SECTION 0: STOREFRONT STATUS & MAINTENANCE MODE (OPTION TO DISABLE STOREFRONT) */}
        <div className={`rounded-3xl border p-6 md:p-8 shadow-xs space-y-6 transition-all ${
          formData.isStorefrontActive
            ? "bg-white border-slate-200/80"
            : "bg-amber-50/40 border-amber-300/80 shadow-md"
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold shadow-sm transition-colors ${
                formData.isStorefrontActive ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-amber-500 text-white"
              }`}>
                <Power className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                    Storefront Website Availability
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    formData.isStorefrontActive
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-amber-100 text-amber-900 border border-amber-300 animate-pulse"
                  }`}>
                    {formData.isStorefrontActive ? "ðŸŸ¢ Active & Online" : "ðŸŸ¡ Disabled / Maintenance"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Control whether the public storefront is accessible to shoppers or paused under scheduled maintenance.
                </p>
              </div>
            </div>

            {/* Main Toggle Button */}
            <div className="flex items-center gap-3 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, isStorefrontActive: !prev.isStorefrontActive }))}
                className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${
                  formData.isStorefrontActive ? "bg-emerald-600" : "bg-slate-300"
                }`}
                title={formData.isStorefrontActive ? "Click to Disable Storefront" : "Click to Enable Storefront"}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform ${
                    formData.isStorefrontActive ? "translate-x-9" : "translate-x-1"
                  }`}
                />
              </button>
              <span className="text-xs font-bold text-slate-700 min-w-[70px]">
                {formData.isStorefrontActive ? "Online" : "Disabled"}
              </span>
            </div>
          </div>

          {/* Detailed explanation & custom maintenance message */}
          {!formData.isStorefrontActive ? (
            <div className="space-y-4 pt-1 animate-fade-in">
              <div className="p-4 rounded-2xl bg-amber-100/70 border border-amber-300/80 text-amber-950 text-xs flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-extrabold text-amber-900">
                    Storefront Website is Disabled (Maintenance Mode Active)
                  </p>
                  <p className="text-amber-800 leading-relaxed text-[11.5px]">
                    Visitors navigating to your website will see the official <strong>Store Under Maintenance</strong> screen with the <strong>AVRO Logo</strong> and your custom maintenance message. Your Admin Panel remains fully accessible so you can work on products, themes, and orders.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Maintenance Headline
                  </label>
                  <input
                    type="text"
                    value={formData.maintenanceHeadline}
                    onChange={(e) => setFormData({ ...formData, maintenanceHeadline: e.target.value })}
                    placeholder="We'll Be Back Shortly"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-blue-500 font-serif font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Maintenance Description
                  </label>
                  <input
                    type="text"
                    value={formData.maintenanceMessage}
                    onChange={(e) => setFormData({ ...formData, maintenanceMessage: e.target.value })}
                    placeholder="Our online boutique is currently undergoing scheduled platform upgrades..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-blue-500 font-sans text-slate-700"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Storefront is publicly accessible and running smoothly. Turn toggle off anytime to put the store in maintenance mode.</span>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 1: SITE BRANDING (LOGO & FAVICON) */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Store Identity & Media Branding
              </h2>
              <p className="text-xs text-slate-500">
                Your primary site logo, browser tab favicon, and public brand title.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Logo Upload & URL */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-800">
                Site Logo <span className="text-slate-400 font-normal">(Navbar, Invoice & Header)</span>
              </label>

              <div className="flex items-center gap-4">
                <div className="w-32 h-16 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 flex items-center justify-center p-2 overflow-hidden flex-shrink-0 shadow-2xs">
                  {formData.logoUrl ? (
                    <img
                      src={formData.logoUrl}
                      alt="Store Logo Preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <img
                      src="/avro-logo.png"
                      alt="Default AVRO"
                      className="max-h-full max-w-full object-contain opacity-70"
                    />
                  )}
                </div>

                <div className="space-y-2 flex-1">
                  <input
                    type="file"
                    ref={logoFileInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleFileUpload(e.target.files[0], "logoUrl", setUploadingLogo);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => logoFileInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5"
                  >
                    {uploadingLogo ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                    )}
                    {uploadingLogo ? "Uploading..." : "Upload Logo from PC"}
                  </button>
                  <span className="text-[10px] text-slate-400 block">
                    Recommended: Transparent PNG, SVG, or WEBP (approx. 200Ã—60px)
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Or Logo Image URL</label>
                <input
                  type="text"
                  value={formData.logoUrl}
                  onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                  placeholder="https://yourdomain.com/logo.png"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Favicon Upload & URL */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-800">
                Favicon <span className="text-slate-400 font-normal">(Browser Tab Icon)</span>
              </label>

              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center p-2 overflow-hidden flex-shrink-0 shadow-2xs">
                  {formData.faviconUrl ? (
                    <img
                      src={formData.faviconUrl}
                      alt="Favicon Preview"
                      className="w-8 h-8 object-contain"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-extrabold text-xs">
                      A
                    </div>
                  )}
                </div>

                <div className="space-y-2 flex-1">
                  <input
                    type="file"
                    ref={faviconFileInputRef}
                    accept="image/*,.ico"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleFileUpload(e.target.files[0], "faviconUrl", setUploadingFavicon);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => faviconFileInputRef.current?.click()}
                    disabled={uploadingFavicon}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5"
                  >
                    {uploadingFavicon ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                    )}
                    {uploadingFavicon ? "Uploading..." : "Upload Favicon from PC"}
                  </button>
                  <span className="text-[10px] text-slate-400 block">
                    Recommended: 32Ã—32 or 64Ã—64 PNG / ICO format
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Or Favicon URL</label>
                <input
                  type="text"
                  value={formData.faviconUrl}
                  onChange={(e) => setFormData({ ...formData, faviconUrl: e.target.value })}
                  placeholder="https://yourdomain.com/favicon.png"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Public Store / Brand Name
            </label>
            <input
              type="text"
              value={formData.brandName}
              onChange={(e) => setFormData({ ...formData, brandName: e.target.value })}
              placeholder="Store brand name"
              className="w-full max-w-md px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            <span className="text-[10px] text-slate-400 block mt-1">
              Appears in browser title, navbar, invoice header, and customer notifications.
            </span>
          </div>
        </div>

        {/* SECTION 2: COMPANY & LEGAL DETAILS (FOR INVOICES & LABELS) */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Company Details & Registered Office
              </h2>
              <p className="text-xs text-slate-500">
                Used dynamically on Tax Invoices, Courier Shipping Labels, and Storefront Footers.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Registered Street Address (Seller / Warehouse)
              </label>
              <input
                type="text"
                value={formData.companyAddress}
                onChange={(e) => setFormData({ ...formData, companyAddress: e.target.value })}
                placeholder="Company street address"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">City</label>
              <input
                type="text"
                value={formData.companyCity}
                onChange={(e) => setFormData({ ...formData, companyCity: e.target.value })}
                placeholder="City"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">State / Province</label>
              <input
                type="text"
                value={formData.companyState}
                onChange={(e) => setFormData({ ...formData, companyState: e.target.value })}
                placeholder="State / Province"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">Postal / PIN Code</label>
              <input
                type="text"
                value={formData.companyPostalCode}
                onChange={(e) => setFormData({ ...formData, companyPostalCode: e.target.value })}
                placeholder="PIN / Postal code"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">Country</label>
              <input
                type="text"
                value={formData.companyCountry}
                onChange={(e) => setFormData({ ...formData, companyCountry: e.target.value })}
                placeholder="Country"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">Customer Support Email</label>
              <input
                type="email"
                value={formData.supportEmail}
                onChange={(e) => setFormData({ ...formData, supportEmail: e.target.value })}
                placeholder="support@yourdomain.com"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">Customer Helpline / Phone</label>
              <input
                type="text"
                value={formData.supportPhone}
                onChange={(e) => setFormData({ ...formData, supportPhone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {/* WhatsApp Floating Button Contact */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <label className="block text-xs font-bold text-emerald-950 mb-1.5 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                <span>WhatsApp Floating Concierge Number</span>
              </label>
              <input
                type="text"
                value={formData.whatsappNumber}
                onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 border border-emerald-300 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
              />
              <span className="text-[11px] text-emerald-800 block mt-1">
                Connected to the 1-tap floating WhatsApp button on all storefront pages.
              </span>
            </div>

            {/* Instagram Profile Link */}
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200">
              <label className="block text-xs font-bold text-rose-950 mb-1.5 flex items-center gap-1.5">
                <Instagram className="w-4 h-4 text-rose-600" />
                <span>Official Instagram URL</span>
              </label>
              <input
                type="text"
                value={formData.instagramUrl}
                onChange={(e) => setFormData({ ...formData, instagramUrl: e.target.value })}
                placeholder="https://instagram.com/aithrithi.in"
                className="w-full px-3.5 py-2.5 border border-rose-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 bg-white"
              />
              <span className="text-[11px] text-rose-800 block mt-1">
                Linked to the homepage &apos;Follow on Instagram&apos; banner, footer, and /instagram lookbook.
              </span>
            </div>

            <div className="md:col-span-2 p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80">
              <label className="block text-xs font-bold text-amber-900 mb-1.5">
                GSTIN / Tax Identification Number
              </label>
              <input
                type="text"
                value={formData.taxId}
                onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                placeholder="Tax registration / GSTIN"
                className="w-full max-w-sm px-3.5 py-2 border border-amber-300 rounded-xl text-xs font-mono font-black text-amber-950 focus:outline-none focus:ring-2 focus:ring-amber-500/30 bg-white"
              />
              <span className="text-[11px] text-amber-800 block mt-1">
                Optional. GST and tax displays are disabled by default across the store. To enable and configure statutory tax reporting, visit Settings &gt; Taxes &amp; GST.
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 4: FOOTER & LEGAL NOTICE */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Footer Copyright & Legal Disclaimer
              </h2>
              <p className="text-xs text-slate-500">
                Shown at the bottom of every page on the public storefront.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Copyright Notice Text
            </label>
            <textarea
              rows={2}
              value={formData.footerText}
              onChange={(e) => setFormData({ ...formData, footerText: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Bottom Save Bar */}
        <div className="sticky bottom-6 z-20 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xl flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Ensure you click <strong className="text-slate-800">Save All Settings</strong> to publish changes live.
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : saveSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Deploying Configuration..." : saveSuccess ? "Saved Successfully!" : "Save All Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
