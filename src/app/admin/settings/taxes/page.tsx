"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Percent,
  ShieldCheck,
  Save,
  CheckCircle2,
  FileText,
  AlertCircle,
  HelpCircle,
  ToggleLeft,
  ToggleRight,
  EyeOff,
  Eye,
  Loader2,
} from "lucide-react";

export default function TaxesSettingsPage() {
  const [enableTax, setEnableTax] = useState(false);
  const [gstin, setGstin] = useState("");
  const [pricesIncludeGst, setPricesIncludeGst] = useState(true);
  const [chargeShippingGst, setChargeShippingGst] = useState(false);
  const [defaultHsnCode, setDefaultHsnCode] = useState("61091000");
  const [defaultGstRate, setDefaultGstRate] = useState("18");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings/taxes")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setEnableTax(Boolean(data.settings.enableTax));
          setGstin(data.settings.gstin || "");
          setPricesIncludeGst(Boolean(data.settings.pricesIncludeGst));
          setChargeShippingGst(Boolean(data.settings.chargeShippingGst));
          setDefaultHsnCode(data.settings.defaultHsnCode || "61091000");
          setDefaultGstRate(data.settings.defaultGstRate || "18");
        }
      })
      .catch((err) => {
        console.error("Failed to load tax settings:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/admin/settings/taxes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enableTax,
          gstin,
          pricesIncludeGst,
          chargeShippingGst,
          defaultHsnCode,
          defaultGstRate,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3500);
      } else {
        setErrorMsg(data.error || "Failed to save tax settings");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Network error while saving settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center min-h-[400px] text-slate-500 font-sans space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-xs font-semibold">Loading tax and statutory settings...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/admin/settings" className="text-xs font-semibold text-slate-500 hover:text-slate-800">
              Settings
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-700">Taxes and GST</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0A192F] tracking-tight mt-1 flex items-center gap-2.5">
            <Percent className="w-6 h-6 text-emerald-600" />
            Taxes & GST Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage tax visibility across your storefront, checkout, invoices, and product price labels.
          </p>
        </div>

        <button
          onClick={() => handleSave()}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Tax Settings"}
        </button>
      </div>

      {saved && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Tax settings saved! Storefront, checkout, and invoices updated successfully.
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600" />
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* ========================================================
            MASTER TAX TOGGLE SWITCH
            ======================================================== */}
        <div className={`p-6 rounded-2xl border transition-all ${
          enableTax
            ? "bg-emerald-50/60 border-emerald-300 shadow-sm"
            : "bg-slate-50 border-slate-300"
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide ${
                  enableTax
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}>
                  {enableTax ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {enableTax ? "Taxes & GST Active" : "Taxes Completely Hidden (Default)"}
                </span>
              </div>
              <h2 className="text-base font-extrabold text-[#0A192F]">
                Enable Tax & GST Across Storefront and Invoices
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                When <strong>disabled (OFF)</strong>, all GST notices, GSTIN numbers, and tax breakdown splits are completely removed from product pages, cart, checkout, thermal receipts, and invoices. Turn this <strong>ON</strong> only if you are registered under GST and require statutory tax invoices.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setEnableTax(!enableTax)}
              className={`flex-shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-black text-xs transition-all shadow-xs cursor-pointer ${
                enableTax
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-300"
              }`}
            >
              {enableTax ? (
                <>
                  <ToggleRight className="w-5 h-5 text-emerald-200" />
                  <span>TAX IS ENABLED</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-5 h-5 text-slate-400" />
                  <span>TAX IS DISABLED</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* GST Registration Details (Active when enableTax is TRUE) */}
        <div className={`p-6 rounded-2xl border transition-all ${
          enableTax ? "bg-white border-slate-200 shadow-2xs space-y-4" : "bg-white/60 border-slate-200 opacity-60 pointer-events-none space-y-4"
        }`}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900">
              Business GST Registration
            </h3>
            {!enableTax && (
              <span className="text-[11px] text-amber-700 font-semibold bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                Inactive — Enable master switch above to configure
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Registered GSTIN Number</label>
              <input
                type="text"
                placeholder="e.g. 32AAACT9021M1Z5"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                disabled={!enableTax}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-sm uppercase bg-white disabled:bg-slate-100"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Printed on customer invoices and receipts only when tax is enabled.
              </span>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Default HSN / SAC Code</label>
              <input
                type="text"
                placeholder="HSN / SAC Code (e.g. 61091000)"
                value={defaultHsnCode}
                onChange={(e) => setDefaultHsnCode(e.target.value)}
                disabled={!enableTax}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-sm bg-white disabled:bg-slate-100"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Default Harmonized System Nomenclature code for your apparel/catalog.
              </span>
            </div>
          </div>
        </div>

        {/* Tax Calculation Logic */}
        <div className={`p-6 rounded-2xl border transition-all ${
          enableTax ? "bg-white border-slate-200 shadow-2xs space-y-4" : "bg-white/60 border-slate-200 opacity-60 pointer-events-none space-y-4"
        }`}>
          <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-3">
            Tax Calculation Protocols
          </h3>

          <div className="space-y-3">
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer">
              <input
                type="checkbox"
                checked={pricesIncludeGst}
                onChange={(e) => setPricesIncludeGst(e.target.checked)}
                disabled={!enableTax}
                className="mt-0.5 w-4 h-4 text-blue-600 rounded"
              />
              <div>
                <strong className="text-slate-900 block font-bold">All Product Prices Include GST (Recommended for India B2C)</strong>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Customers pay exactly the amount displayed on the product page. The tax component is reverse-calculated on invoices.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer">
              <input
                type="checkbox"
                checked={chargeShippingGst}
                onChange={(e) => setChargeShippingGst(e.target.checked)}
                disabled={!enableTax}
                className="mt-0.5 w-4 h-4 text-blue-600 rounded"
              />
              <div>
                <strong className="text-slate-900 block font-bold">Charge GST on Express Shipping Rates (18%)</strong>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Applies standard logistics GST on courier charges.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* GST Rates Slab */}
        <div className={`p-6 rounded-2xl border transition-all ${
          enableTax ? "bg-white border-slate-200 shadow-2xs space-y-4" : "bg-white/60 border-slate-200 opacity-60 pointer-events-none space-y-4"
        }`}>
          <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-3">
            Default Standard GST Slab
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {["0", "5", "12", "18", "28"].map((rate) => (
              <button
                type="button"
                key={rate}
                disabled={!enableTax}
                onClick={() => setDefaultGstRate(rate)}
                className={`p-3.5 rounded-2xl border text-center transition-all ${
                  defaultGstRate === rate && enableTax
                    ? "border-blue-600 bg-blue-50 text-blue-800 shadow-xs font-black"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50 font-bold"
                }`}
              >
                <span className="text-lg block">{rate}% GST</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  {rate === "18" && "Standard Apparel"}
                  {rate === "12" && "Processed Goods"}
                  {rate === "5" && "Apparel < ₹1000"}
                  {rate === "0" && "Exempt"}
                  {rate === "28" && "Luxury"}
                </span>
              </button>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 text-[11px] space-y-1">
            <strong>State vs Interstate Tax Routing:</strong>
            <p className="text-blue-800">
              Orders shipped within your registered state are automatically split into <strong>CGST + SGST</strong>. Orders delivered to other states apply <strong>IGST</strong>.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
