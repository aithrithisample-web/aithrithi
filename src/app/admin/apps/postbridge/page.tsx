"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck,
  Save,
  CheckCircle2,
  RefreshCw,
  Download,
  Upload,
  Send,
  AlertCircle,
  Lock,
  ExternalLink,
  Package,
} from "lucide-react";
import { LockedFeatureBanner } from "@/components/admin/LockedFeatureBanner";
import { UpgradePlanModal } from "@/components/admin/UpgradePlanModal";
import { PlanTier } from "@/lib/license-core";

export default function PostBridgeIntegrationPage() {
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(true);
  const [plan, setPlan] = useState<PlanTier>("BASIC");
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<"SETTINGS" | "DISPATCH">("SETTINGS");
  const [isEnabled, setIsEnabled] = useState(false);
  const [config, setConfig] = useState({
    apiBaseUrl: "https://api.postbridge.in/v1",
    apiKey: "",
    merchantId: "",
    serviceType: "SPEED_POST" as "SPEED_POST" | "BUSINESS_PARCEL" | "REGISTERED_PARCEL",
    pickupPincode: "",
    senderName: "",
    senderPhone: "+91 94965 90984",
    senderAddress: "",
    defaultWeightGrams: 500,
    trackingUrlTemplate: "https://postbridge.in/track?id={TRACKING_NUMBER}",
    autoDispatchOnPaid: false,
    codEnabled: true,
  });

  const [orders, setOrders] = useState<any[]>([]);
  const [manualTrackingMap, setManualTrackingMap] = useState<Record<string, string>>({});
  const [bulkPreview, setBulkPreview] = useState<Array<{ orderNumber: string; trackingNumber: string }>>([]);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [importingBulk, setImportingBulk] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showNotice = (type: "success" | "error", text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/shipping/postbridge");
      const data = await res.json();
      if (data.success) {
        setAllowed(Boolean(data.allowed));
        setPlan((data.plan as PlanTier) || "BASIC");
        setIsEnabled(Boolean(data.isEnabled));
        if (data.config) {
          setConfig((prev) => ({ ...prev, ...data.config }));
        }
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      }
    } catch {
      showNotice("error", "Failed to load PostBridge settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!allowed) {
      setUpgradeModalOpen(true);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/shipping/postbridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SAVE", isEnabled, config }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showNotice("error", data.error || "Failed to save PostBridge configuration.");
        return;
      }
      showNotice("success", data.message || "PostBridge settings saved.");
    } catch {
      showNotice("error", "Network error saving PostBridge settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (!allowed) {
      setUpgradeModalOpen(true);
      return;
    }
    setTesting(true);
    try {
      const res = await fetch("/api/admin/shipping/postbridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TEST_CONNECTION",
          apiBaseUrl: config.apiBaseUrl,
          apiKey: config.apiKey,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showNotice("error", data.error || "Connection test failed.");
      } else {
        showNotice("success", data.message || "PostBridge API reachable.");
      }
    } catch {
      showNotice("error", "Network error probing PostBridge API.");
    } finally {
      setTesting(false);
    }
  };

  const handleDispatchOrder = async (orderId: string, manualTrackingNumber?: string) => {
    if (!allowed) {
      setUpgradeModalOpen(true);
      return;
    }
    setDispatchingId(orderId);
    try {
      const res = await fetch("/api/admin/shipping/postbridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DISPATCH_ORDER",
          orderId,
          manualTrackingNumber: manualTrackingNumber || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showNotice("error", data.error || "Dispatch failed.");
        return;
      }
      showNotice("success", data.message);
      await loadData();
    } catch {
      showNotice("error", "Failed to dispatch order.");
    } finally {
      setDispatchingId(null);
    }
  };

  const parseCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const handleBulkCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        showNotice("error", "CSV file needs a header row and at least one data row.");
        return;
      }
      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
      const ordIdx = headers.findIndex((h) =>
        ["ordernumber", "orderno", "orderid", "reference", "refno"].includes(h)
      );
      const trkIdx = headers.findIndex((h) =>
        ["trackingnumber", "articlenumber", "awb", "barcode", "trackingid", "tracking"].includes(h)
      );

      if (ordIdx === -1 || trkIdx === -1) {
        showNotice(
          "error",
          "Could not find OrderNumber and TrackingNumber / ArticleNumber / AWB columns in CSV."
        );
        return;
      }

      const parsedEntries: Array<{ orderNumber: string; trackingNumber: string }> = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const orderNumber = (cols[ordIdx] || "").trim();
        const trackingNumber = (cols[trkIdx] || "").trim();
        if (orderNumber && trackingNumber) {
          parsedEntries.push({ orderNumber, trackingNumber });
        }
      }

      if (parsedEntries.length === 0) {
        showNotice("error", "No valid orderNumber + trackingNumber rows found in CSV.");
        return;
      }
      setBulkPreview(parsedEntries);
      showNotice("success", `Parsed ${parsedEntries.length} PostBridge tracking rows ready to import.`);
    } catch {
      showNotice("error", "Failed to read CSV file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleApplyBulkImport = async () => {
    if (!allowed) {
      setUpgradeModalOpen(true);
      return;
    }
    if (bulkPreview.length === 0) return;
    setImportingBulk(true);
    try {
      const res = await fetch("/api/admin/shipping/postbridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "IMPORT_TRACKING_BULK", entries: bulkPreview }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showNotice("error", data.error || "Bulk import failed.");
        return;
      }
      showNotice("success", data.message);
      setBulkPreview([]);
      await loadData();
    } catch {
      showNotice("error", "Network error applying bulk tracking updates.");
    } finally {
      setImportingBulk(false);
    }
  };

  const pendingOrders = orders.filter((o) => o.orderStatus !== "SHIPPED");

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/admin/apps" className="text-xs font-semibold text-slate-500 hover:text-slate-800">
              Apps
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-700">PostBridge (India Post)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-200">
              Grow &amp; Plus
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0A192F] tracking-tight mt-1 flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-amber-600" />
            PostBridge — India Post &amp; Speed Post Automation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Automate India Post Speed Post &amp; Business Parcel bookings via PostBridge API or 1-click bulk CSV dispatch &amp; tracking import.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing || !allowed}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? "animate-spin" : ""}`} />
            Test API Ping
          </button>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving || !allowed}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Configuration"}
          </button>
        </div>
      </div>

      {/* Grow+ Feature Gate */}
      {!loading && !allowed && (
        <LockedFeatureBanner
          feature="courierIntegrations"
          currentPlan={plan}
          onUpgradeSuccess={loadData}
        />
      )}

      {notice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("SETTINGS")}
          className={`pb-3 px-4 border-b-2 transition cursor-pointer ${
            activeTab === "SETTINGS"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          1. PostBridge API &amp; Contract Settings
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("DISPATCH")}
          className={`pb-3 px-4 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
            activeTab === "DISPATCH"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>2. Dispatch &amp; Bulk CSV Sync</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800">
            {pendingOrders.length} Ready
          </span>
        </button>
      </div>

      {activeTab === "SETTINGS" && (
        <form onSubmit={handleSave} className="space-y-6 text-xs">
          {/* Enable & API Credentials */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  PostBridge Account &amp; API Credentials
                </h3>
                <p className="text-[11px] text-slate-500">
                  Works both with PostBridge API access and Bulk CSV Upload on{" "}
                  <a
                    href="https://postbridge.in"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 font-semibold hover:underline inline-flex items-center gap-0.5"
                  >
                    postbridge.in <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  disabled={!allowed}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="font-bold text-slate-800">Enable PostBridge Integration</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">PostBridge API Base URL</label>
                <input
                  type="url"
                  disabled={!allowed}
                  value={config.apiBaseUrl}
                  onChange={(e) => setConfig({ ...config, apiBaseUrl: e.target.value })}
                  placeholder="https://api.postbridge.in/v1"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">API Bearer Token / Secret Key</label>
                <input
                  type="password"
                  disabled={!allowed}
                  value={config.apiKey}
                  onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                  placeholder="Enter PostBridge API key (optional for CSV mode)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  India Post Contract / PostBridge Merchant ID
                </label>
                <input
                  type="text"
                  disabled={!allowed}
                  value={config.merchantId}
                  onChange={(e) => setConfig({ ...config, merchantId: e.target.value })}
                  placeholder="e.g. PB-MERCHANT-ID"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">India Post Service Type</label>
                <select
                  disabled={!allowed}
                  value={config.serviceType}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      serviceType: e.target.value as "SPEED_POST" | "BUSINESS_PARCEL" | "REGISTERED_PARCEL",
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold disabled:bg-slate-100"
                >
                  <option value="SPEED_POST">India Post Speed Post</option>
                  <option value="BUSINESS_PARCEL">India Post Business Parcel (BNPL / COD)</option>
                  <option value="REGISTERED_PARCEL">Registered Parcel</option>
                </select>
              </div>
            </div>
          </div>

          {/* Sender & Parcel Defaults */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-3">
              Dispatch Origin, Parcel Defaults &amp; Tracking
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Pickup / Dispatch PIN Code</label>
                <input
                  type="text"
                  disabled={!allowed}
                  value={config.pickupPincode}
                  onChange={(e) => setConfig({ ...config, pickupPincode: e.target.value })}
                  placeholder="6-digit origin PIN"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Default Parcel Weight (Grams)</label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  disabled={!allowed}
                  value={config.defaultWeightGrams}
                  onChange={(e) =>
                    setConfig({ ...config, defaultWeightGrams: Math.max(50, Number(e.target.value) || 500) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Sender Contact Phone</label>
                <input
                  type="text"
                  disabled={!allowed}
                  value={config.senderPhone}
                  onChange={(e) => setConfig({ ...config, senderPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono disabled:bg-slate-100"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-slate-700 font-bold mb-1">
                  Tracking URL Template (uses {"{TRACKING_NUMBER}"})
                </label>
                <input
                  type="text"
                  disabled={!allowed}
                  value={config.trackingUrlTemplate}
                  onChange={(e) => setConfig({ ...config, trackingUrlTemplate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs disabled:bg-slate-100"
                />
              </div>
            </div>
          </div>
        </form>
      )}

      {activeTab === "DISPATCH" && (
        <div className="space-y-6 text-xs">
          {/* Bulk CSV Workflow Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  PostBridge Bulk CSV Bridge (Non-API &amp; High-Volume Dispatch)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Export unshipped orders for PostBridge upload, then import the assigned India Post barcodes CSV back to update orders and notify buyers.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {allowed ? (
                  <a
                    href="/api/admin/shipping/postbridge?action=export_csv"
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 shadow-xs transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Unshipped Orders CSV
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setUpgradeModalOpen(true)}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-white font-bold flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" /> Unlock on Grow
                  </button>
                )}

                <label
                  className={`px-4 py-2 rounded-xl border font-bold flex items-center gap-1.5 transition ${
                    allowed
                      ? "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200 cursor-pointer"
                      : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import Tracking CSV
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    disabled={!allowed}
                    onChange={handleBulkCsvUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {bulkPreview.length > 0 && (
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between">
                  <strong className="text-blue-900">
                    Ready to Import {bulkPreview.length} Tracking Number(s)
                  </strong>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkPreview([])}
                      className="px-3 py-1 rounded-lg bg-white border border-slate-300 text-slate-600 font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={importingBulk}
                      onClick={handleApplyBulkImport}
                      className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                    >
                      {importingBulk ? "Updating..." : "Apply & Send Tracking Alerts"}
                    </button>
                  </div>
                </div>
                <div className="max-h-40 overflow-y-auto bg-white rounded-lg border border-blue-100 p-2 font-mono text-[11px] space-y-1">
                  {bulkPreview.map((row, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{row.orderNumber}</span>
                      <span className="text-emerald-700 font-bold">{row.trackingNumber}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Per-Order Dispatch Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <strong className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-600" />
                Orders Ready for PostBridge Dispatch ({pendingOrders.length})
              </strong>
            </div>

            {pendingOrders.length === 0 ? (
              <div className="p-10 text-center text-slate-400 font-semibold">
                All active orders have already been shipped.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Order</th>
                      <th className="py-3 px-4">Customer &amp; Pincode</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">India Post Article / AWB (Optional if API set)</th>
                      <th className="py-3 px-4 text-right">Dispatch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingOrders.map((ord) => {
                      let addr: any = {};
                      try {
                        addr = ord.shippingAddressJson ? JSON.parse(ord.shippingAddressJson) : {};
                      } catch {}
                      return (
                        <tr key={ord.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-bold text-slate-900">
                            <div>#{ord.orderNumber}</div>
                            <span className="text-[10px] text-slate-400 font-normal">
                              {ord.orderStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{ord.customerName}</div>
                            <div className="text-[11px] text-slate-500">
                              {[addr.city, addr.state, addr.postalCode].filter(Boolean).join(", ") || "—"}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold">₹{Number(ord.total || 0).toLocaleString("en-IN")}</div>
                            <span className="text-[10px] text-slate-500 uppercase">{ord.paymentMethod}</span>
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              disabled={!allowed}
                              value={manualTrackingMap[ord.id] || ""}
                              onChange={(e) =>
                                setManualTrackingMap((prev) => ({ ...prev, [ord.id]: e.target.value }))
                              }
                              placeholder={config.apiKey ? "Auto from API or paste barcode" : "Paste Speed Post / PostBridge barcode"}
                              className="w-56 px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-[11px] bg-white disabled:bg-slate-100"
                            />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              disabled={!allowed || dispatchingId === ord.id}
                              onClick={() => handleDispatchOrder(ord.id, manualTrackingMap[ord.id])}
                              className="px-3.5 py-1.5 rounded-lg bg-[#0A192F] hover:bg-blue-700 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              {dispatchingId === ord.id ? "Dispatching..." : "Dispatch"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <UpgradePlanModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        currentPlan={plan}
        recommendedTarget="GROW"
        onSuccess={loadData}
      />
    </div>
  );
}
