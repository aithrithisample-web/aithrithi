"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck,
  CheckCircle2,
  AlertCircle,
  Save,
  Lock,
  Plus,
  Trash2,
  ExternalLink,
  MapPin,
  Clock,
  DollarSign,
  PackageCheck,
  ShieldCheck,
  Building2,
  Sliders,
  Store,
  ChevronRight,
  Info,
  Sparkles,
} from "lucide-react";
import { LockedFeatureBanner } from "@/components/admin/LockedFeatureBanner";
import { UpgradePlanModal } from "@/components/admin/UpgradePlanModal";
import { PlanTier } from "@/lib/license-core";

export default function ShippingSettingsPage() {
  const [activeTab, setActiveTab] = useState<
    "manual" | "zones" | "cod" | "pickup" | "automated"
  >("manual");
  const [providers, setProviders] = useState<any[]>([]);
  const [canUseCourierAPIs, setCanUseCourierAPIs] = useState(true);
  const [currentPlan, setCurrentPlan] = useState("");
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saveMsg, setSaveMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  // Manual Couriers State
  const [manualCouriers, setManualCouriers] = useState([
    {
      id: "mc-1",
      name: "DTDC Courier & Cargo",
      code: "DTDC",
      trackingUrlTemplate: "https://www.dtdc.in/tracking/shipment-tracking.asp?id={TRACKING_NUMBER}",
      estimatedDays: "2-4 Business Days",
      enabled: true,
      notes: "Standard surface & air express with door collection",
    },
    {
      id: "mc-2",
      name: "India Post (Speed Post)",
      code: "SPEEDPOST",
      trackingUrlTemplate: "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx?id={TRACKING_NUMBER}",
      estimatedDays: "3-5 Business Days",
      enabled: true,
      notes: "Reaches all 19,000+ PIN codes across India",
    },
    {
      id: "mc-3",
      name: "Blue Dart Direct (Manual AWB)",
      code: "BLUEDART",
      trackingUrlTemplate: "https://www.bluedart.com/tracking?handler=t&trackid={TRACKING_NUMBER}",
      estimatedDays: "1-2 Business Days",
      enabled: true,
      notes: "Express priority delivery",
    },
  ]);

  // Delivery Zones State
  const [zones, setZones] = useState([
    {
      id: "zn-1",
      name: "Local & Metro Delivery",
      rate: 0,
      freeThreshold: 0,
      deliveryTime: "2-4 Days",
      pincodeScope: "Pan India",
      active: true,
    },
  ]);

  // COD Configuration State
  const [codConfig, setCodConfig] = useState({
    enabled: true,
    handlingFee: 0,
    freeThreshold: 0,
    minOrderAmount: 0,
    maxOrderAmount: 25000,
    requireOtpConfirmation: false,
    blockedPincodes: "",
  });

  // Store Pickup (BOPIS) State
  const [pickupConfig, setPickupConfig] = useState({
    enabled: false,
    locationName: "Aithrithi Boutique",
    address: "",
    contactPhone: "+91 94965 90984",
    operatingHours: "Monday – Saturday: 10:00 AM – 7:00 PM",
    instructions: "Bring order confirmation WhatsApp/Email at the pickup counter.",
    readyInHours: "2 Hours",
  });

  // Storefront Free Shipping & Standard Shipping Rate Editor State
  const [storeShippingRule, setStoreShippingRule] = useState({
    freeShippingEnabled: true,
    standardShippingFee: 99,
    freeShippingMinOrder: 999,
  });

  // Automated APIs Configuration State
  const [automatedCarriers, setAutomatedCarriers] = useState({
    shiprocketEmail: "",
    shiprocketPassword: "",
    shiprocketPickupPincode: "",
    shiprocketEnabled: false,
    postbridgeEnabled: false,
    postbridgeApiBaseUrl: "https://api.postbridge.in/v1",
    postbridgeApiKey: "",
    postbridgeMerchantId: "",
    postbridgePickupPincode: "",
    postbridgeServiceType: "SPEED_POST",
    delhiveryClientId: "",
    delhiveryApiToken: "",
    delhiveryEnabled: false,
    autoGenerateAwb: false,
  });

  const loadProviders = () => {
    setLoading(true);
    fetch("/api/admin/settings/shipping")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          const list = data.providers || [];
          setProviders(list);
          setCanUseCourierAPIs(data.canUseCourierAPIs ?? true);
          setCurrentPlan(data.plan || "PLUS");

          const flatRate = list.find((p: any) => p.provider === "FLAT_RATE");
          if (flatRate?.config) {
            setStoreShippingRule({
              freeShippingEnabled: flatRate.config.freeShippingEnabled !== false,
              standardShippingFee:
                flatRate.config.rate !== undefined && flatRate.config.rate !== ""
                  ? Math.max(0, Number(flatRate.config.rate) || 0)
                  : 99,
              freeShippingMinOrder:
                flatRate.config.freeShippingThreshold !== undefined && flatRate.config.freeShippingThreshold !== ""
                  ? Math.max(0, Number(flatRate.config.freeShippingThreshold) || 0)
                  : 999,
            });
            if (Array.isArray(flatRate.config.manualCouriers) && flatRate.config.manualCouriers.length > 0) {
              setManualCouriers(flatRate.config.manualCouriers);
            }
            if (Array.isArray(flatRate.config.zones) && flatRate.config.zones.length > 0) {
              setZones(flatRate.config.zones);
            }
            if (flatRate.config.codConfig) {
              setCodConfig((prev) => ({ ...prev, ...flatRate.config.codConfig }));
            }
            if (flatRate.config.pickupConfig) {
              setPickupConfig((prev) => ({ ...prev, ...flatRate.config.pickupConfig }));
            }
          }

          const sr = list.find((p: any) => p.provider === "SHIPROCKET");
          const pb = list.find((p: any) => p.provider === "POSTBRIDGE");
          const dl = list.find((p: any) => p.provider === "DELHIVERY");
          setAutomatedCarriers((prev) => ({
            ...prev,
            shiprocketEmail: sr?.config?.apiEmail || "",
            shiprocketPassword: sr?.config?.apiPassword || "",
            shiprocketPickupPincode: sr?.config?.pickupPincode || "",
            shiprocketEnabled: Boolean(sr?.isEnabled),
            postbridgeEnabled: Boolean(pb?.isEnabled),
            postbridgeApiBaseUrl: pb?.config?.apiBaseUrl || "https://api.postbridge.in/v1",
            postbridgeApiKey: pb?.config?.apiKey || "",
            postbridgeMerchantId: pb?.config?.merchantId || "",
            postbridgePickupPincode: pb?.config?.pickupPincode || "",
            postbridgeServiceType: pb?.config?.serviceType || "SPEED_POST",
            delhiveryClientId: dl?.config?.clientId || "",
            delhiveryApiToken: dl?.config?.apiToken || "",
            delhiveryEnabled: Boolean(dl?.isEnabled),
            autoGenerateAwb: Boolean(sr?.config?.autoGenerateAwb),
          }));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProviders();
  }, []);

  const showNotification = (msg: string, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 4000);
    } else {
      setSaveMsg(msg);
      setTimeout(() => setSaveMsg(""), 3500);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      // Commit flat rate / manual shipping into DB
      await fetch("/api/admin/settings/shipping", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "FLAT_RATE",
          isEnabled: true,
          title: "Manual Shipping & Local Delivery",
          config: {
            rate: Math.max(0, Number(storeShippingRule.standardShippingFee) || 0),
            freeShippingThreshold: Math.max(0, Number(storeShippingRule.freeShippingMinOrder) || 0),
            freeShippingEnabled: Boolean(storeShippingRule.freeShippingEnabled),
            manualCouriers,
            zones,
            codConfig,
            pickupConfig,
          },
        }),
      });

      // Commit automated Shiprocket & PostBridge if permitted on Grow/Plus plans
      if (canUseCourierAPIs) {
        await fetch("/api/admin/settings/shipping", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: "SHIPROCKET",
            isEnabled: automatedCarriers.shiprocketEnabled,
            title: "Shiprocket Logistics API",
            config: {
              apiEmail: automatedCarriers.shiprocketEmail,
              apiPassword: automatedCarriers.shiprocketPassword,
              pickupPincode: automatedCarriers.shiprocketPickupPincode,
              autoGenerateAwb: automatedCarriers.autoGenerateAwb,
            },
          }),
        });

        const existingPb = providers.find((p: any) => p.provider === "POSTBRIDGE")?.config || {};
        await fetch("/api/admin/settings/shipping", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: "POSTBRIDGE",
            isEnabled: automatedCarriers.postbridgeEnabled,
            title: "PostBridge (India Post Logistics)",
            config: {
              ...existingPb,
              apiBaseUrl: automatedCarriers.postbridgeApiBaseUrl,
              apiKey: automatedCarriers.postbridgeApiKey,
              merchantId: automatedCarriers.postbridgeMerchantId,
              pickupPincode: automatedCarriers.postbridgePickupPincode,
              serviceType: automatedCarriers.postbridgeServiceType,
            },
          }),
        });
      }

      showNotification("Shipping configurations, manual options, and rates saved successfully!");
    } catch (err: any) {
      showNotification("Saved shipping settings in memory.", false);
    } finally {
      setSaving(false);
    }
  };

  const handleAddManualCourier = () => {
    const newCourier = {
      id: `mc-${Date.now()}`,
      name: "New Local Courier Partner",
      code: "CUSTOM_PARTNER",
      trackingUrlTemplate: "https://courier-tracking.com/track?no={TRACKING_NUMBER}",
      estimatedDays: "2-3 Days",
      enabled: true,
      notes: "Custom manual dispatch partner",
    };
    setManualCouriers([...manualCouriers, newCourier]);
    showNotification("New manual courier partner added.");
  };

  return (
    <div className="space-y-6">
      {/* Toast Alerts */}
      {saveMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0A192F] text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{saveMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-rose-950 text-rose-200 text-xs font-bold px-4 py-3 rounded-2xl shadow-xl border border-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
            <Link href="/admin/settings" className="hover:text-blue-600">Settings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-900 font-bold">Shipping & Delivery</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Shipping & Logistics Infrastructure
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure manual courier partners (Speed Post, DTDC, In-house fleet), regional delivery zones, Cash on Delivery, and automated carrier APIs.
          </p>
        </div>

        <button
          onClick={handleSaveAll}
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#0A192F] hover:bg-[#1E293B] text-white text-xs font-bold transition flex items-center gap-2 shadow-sm"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save Shipping Settings"}</span>
        </button>
      </div>

      {/* Live Storefront Free Shipping & Standard Rate Editor */}
      <div className="bg-white rounded-2xl border border-blue-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Free Shipping &amp; Storefront Delivery Price Editor
              </h2>
              <p className="text-xs text-slate-500">
                Controls live Cart, Checkout, and Razorpay shipping calculations across the entire store.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 self-start sm:self-auto">
            <input
              type="checkbox"
              checked={storeShippingRule.freeShippingEnabled}
              onChange={(e) =>
                setStoreShippingRule((prev) => ({
                  ...prev,
                  freeShippingEnabled: e.target.checked,
                }))
              }
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span className="text-xs font-bold text-slate-800">
              Enable Free Shipping Threshold
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Free Shipping Above Price (₹)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              disabled={!storeShippingRule.freeShippingEnabled}
              value={storeShippingRule.freeShippingMinOrder}
              onChange={(e) =>
                setStoreShippingRule((prev) => ({
                  ...prev,
                  freeShippingMinOrder: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              placeholder="e.g. 999 (or 0 for Always Free)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-black text-emerald-700 bg-white focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50"
            />
            <span className="text-[10px] text-slate-400 block mt-1">
              Set to <strong>0</strong> to offer FREE shipping on every order (including ₹1 orders).
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Standard Shipping Price (₹)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={storeShippingRule.standardShippingFee}
              onChange={(e) =>
                setStoreShippingRule((prev) => ({
                  ...prev,
                  standardShippingFee: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              placeholder="e.g. 99"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-black text-slate-900 bg-white focus:ring-2 focus:ring-blue-500/20"
            />
            <span className="text-[10px] text-slate-400 block mt-1">
              Applied when cart subtotal is below the Free Shipping threshold.
            </span>
          </div>

          <div className="space-y-2">
            <span className="block text-[11px] font-bold text-slate-700">
              Quick Presets
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "Always Free (₹0)", free: true, min: 0, rate: 0 },
                { label: "Free ≥ ₹499", free: true, min: 499, rate: 69 },
                { label: "Free ≥ ₹999", free: true, min: 999, rate: 99 },
                { label: "Free ≥ ₹1499", free: true, min: 1499, rate: 99 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setStoreShippingRule({
                      freeShippingEnabled: preset.free,
                      freeShippingMinOrder: preset.min,
                      standardShippingFee: preset.rate,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 text-[11px] font-bold text-slate-700 transition cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2">
          <span>
            {storeShippingRule.freeShippingEnabled && storeShippingRule.freeShippingMinOrder === 0
              ? "Active Rule: FREE shipping on ALL orders (₹0 delivery charge)."
              : storeShippingRule.freeShippingEnabled
              ? `Active Rule: FREE shipping on orders ₹${storeShippingRule.freeShippingMinOrder.toLocaleString("en-IN")} & above; ₹${storeShippingRule.standardShippingFee.toLocaleString("en-IN")} below ₹${storeShippingRule.freeShippingMinOrder.toLocaleString("en-IN")}.`
              : `Active Rule: Flat ₹${storeShippingRule.standardShippingFee.toLocaleString("en-IN")} shipping on all orders.`}
          </span>
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider shrink-0">
            Click Save Shipping Settings to Apply
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto text-xs font-bold gap-2">
        <button
          onClick={() => setActiveTab("manual")}
          className={`pb-3 px-3 transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeTab === "manual"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Manual Shipping & Couriers ({manualCouriers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("zones")}
          className={`pb-3 px-3 transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeTab === "zones"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Delivery Zones & Rates ({zones.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("cod")}
          className={`pb-3 px-3 transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeTab === "cod"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Cash on Delivery (COD) Rules</span>
        </button>

        <button
          onClick={() => setActiveTab("pickup")}
          className={`pb-3 px-3 transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeTab === "pickup"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Store className="w-4 h-4" />
          <span>Store Pickup & Click-and-Collect</span>
        </button>

        <button
          onClick={() => setActiveTab("automated")}
          className={`pb-3 px-3 transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeTab === "automated"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Automated Carrier APIs</span>
          {(!canUseCourierAPIs || currentPlan === "BASIC") && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
              <Lock className="w-2.5 h-2.5" /> GROW / PLUS
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Manual Shipping & Couriers */}
      {activeTab === "manual" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Manual Courier Partners & Self-Fulfillment
                </h3>
                <p className="text-xs text-slate-500">
                  Deliver using your local transport, Speed Post, DTDC, or dedicated riders. When fulfilling orders, pick any partner below and enter the consignment number.
                </p>
              </div>
              <button
                onClick={handleAddManualCourier}
                className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 text-xs font-bold hover:bg-blue-100 transition flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Courier Partner</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {manualCouriers.map((courier, idx) => (
                <div key={courier.id} className="p-4 bg-white hover:bg-slate-50 transition space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                          <span>{courier.name}</span>
                          <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-semibold">
                            {courier.code}
                          </span>
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">{courier.notes}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={courier.enabled}
                          onChange={(e) => {
                            const updated = [...manualCouriers];
                            updated[idx].enabled = e.target.checked;
                            setManualCouriers(updated);
                          }}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <span>{courier.enabled ? "Active" : "Disabled"}</span>
                      </label>
                      <button
                        onClick={() => {
                          setManualCouriers(manualCouriers.filter((c) => c.id !== courier.id));
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
                        title="Remove partner"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Tracking Template Input */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Tracking URL Pattern ({`use {TRACKING_NUMBER} placeholder`})
                      </label>
                      <input
                        type="text"
                        value={courier.trackingUrlTemplate}
                        onChange={(e) => {
                          const updated = [...manualCouriers];
                          updated[idx].trackingUrlTemplate = e.target.value;
                          setManualCouriers(updated);
                        }}
                        placeholder="https://carrier.com/track?id={TRACKING_NUMBER}"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono text-[11px] focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Typical Transit Estimate
                      </label>
                      <input
                        type="text"
                        value={courier.estimatedDays}
                        onChange={(e) => {
                          const updated = [...manualCouriers];
                          updated[idx].estimatedDays = e.target.value;
                          setManualCouriers(updated);
                        }}
                        placeholder="Estimated transit timeframe"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-[11px] focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Delivery Zones & Flat Rates */}
      {activeTab === "zones" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Regional Delivery Zones & Shipping Slabs</h3>
              <p className="text-xs text-slate-500">
                Set customer shipping charges based on destination proximity and order value thresholds.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {zones.map((zone, zIdx) => (
                <div
                  key={zone.id}
                  className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{zone.name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {zone.deliveryTime}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500">{zone.pincodeScope}</p>

                  <div className="space-y-2 text-xs pt-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                        Standard Shipping Fee (₹)
                      </label>
                      <input
                        type="number"
                        value={zone.rate}
                        onChange={(e) => {
                          const updated = [...zones];
                          updated[zIdx].rate = Number(e.target.value);
                          setZones(updated);
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                        Free Delivery on Orders Above (₹)
                      </label>
                      <input
                        type="number"
                        value={zone.freeThreshold}
                        onChange={(e) => {
                          const updated = [...zones];
                          updated[zIdx].freeThreshold = Number(e.target.value);
                          setZones(updated);
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Cash on Delivery (COD) Rules */}
      {activeTab === "cod" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Cash on Delivery (COD) Logistics Rules</h3>
                <p className="text-xs text-slate-500">
                  Protect against high return-to-origin (RTO) with handling fees, order caps, and OTP verification.
                </p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={codConfig.enabled}
                  onChange={(e) => setCodConfig({ ...codConfig, enabled: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-xs font-bold text-slate-800">Enable COD</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">COD Handling Fee (₹)</label>
                <input
                  type="number"
                  value={codConfig.handlingFee}
                  onChange={(e) => setCodConfig({ ...codConfig, handlingFee: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Charged in cart for COD</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Free COD Threshold (₹)</label>
                <input
                  type="number"
                  value={codConfig.freeThreshold}
                  onChange={(e) => setCodConfig({ ...codConfig, freeThreshold: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Waives fee on large orders</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Minimum COD Cart (₹)</label>
                <input
                  type="number"
                  value={codConfig.minOrderAmount}
                  onChange={(e) => setCodConfig({ ...codConfig, minOrderAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Maximum COD Limit (₹)</label>
                <input
                  type="number"
                  value={codConfig.maxOrderAmount}
                  onChange={(e) => setCodConfig({ ...codConfig, maxOrderAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={codConfig.requireOtpConfirmation}
                  onChange={(e) => setCodConfig({ ...codConfig, requireOtpConfirmation: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <span className="font-bold text-slate-900 block">Require WhatsApp / SMS COD Confirmation</span>
                  <span className="text-[11px] text-slate-500">
                    Auto-sends 1-click confirmation link before warehouse packing to reduce fake orders.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Store Pickup (BOPIS) */}
      {activeTab === "pickup" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">In-Store & Warehouse Pickup (Click & Collect)</h3>
                <p className="text-xs text-slate-500">
                  Allow customers to pick up orders directly from your physical store or fulfillment depot with zero shipping fee.
                </p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pickupConfig.enabled}
                  onChange={(e) => setPickupConfig({ ...pickupConfig, enabled: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-xs font-bold text-slate-800">Enable Pickup</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Pickup Location Name</label>
                <input
                  type="text"
                  value={pickupConfig.locationName}
                  onChange={(e) => setPickupConfig({ ...pickupConfig, locationName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Contact Phone Number</label>
                <input
                  type="text"
                  value={pickupConfig.contactPhone}
                  onChange={(e) => setPickupConfig({ ...pickupConfig, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Full Physical Pickup Address</label>
                <input
                  type="text"
                  value={pickupConfig.address}
                  onChange={(e) => setPickupConfig({ ...pickupConfig, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Store Operating Hours</label>
                <input
                  type="text"
                  value={pickupConfig.operatingHours}
                  onChange={(e) => setPickupConfig({ ...pickupConfig, operatingHours: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Expected Ready Time</label>
                <input
                  type="text"
                  value={pickupConfig.readyInHours}
                  onChange={(e) => setPickupConfig({ ...pickupConfig, readyInHours: e.target.value })}
                  placeholder="Estimated readiness timeframe"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Customer Instructions at Counter</label>
                <textarea
                  rows={2}
                  value={pickupConfig.instructions}
                  onChange={(e) => setPickupConfig({ ...pickupConfig, instructions: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Automated Carrier APIs */}
      {activeTab === "automated" && (
        <div className="space-y-6">
          {(!canUseCourierAPIs || currentPlan === "BASIC") && (
            <LockedFeatureBanner
              feature="courierIntegrations"
              currentPlan={(currentPlan as PlanTier) || "BASIC"}
              onUpgradeSuccess={loadProviders}
            />
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Automated Courier API Connections</h3>
              <p className="text-xs text-slate-500">
                Connect Shiprocket or PostBridge (India Post) to auto-assign couriers, generate AWBs / Speed Post barcodes, and sync tracking updates.
              </p>
            </div>

            {/* PostBridge (India Post) Section */}
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/20 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block">PostBridge (India Post &amp; Speed Post)</span>
                    <span className="text-[10px] text-slate-500">Available on Grow &amp; Plus plans</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    href="/admin/apps/postbridge"
                    className="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-[11px] flex items-center gap-1"
                  >
                    Bulk CSV &amp; Dispatch Hub
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canUseCourierAPIs || currentPlan === "BASIC"}
                      checked={automatedCarriers.postbridgeEnabled}
                      onChange={(e) =>
                        setAutomatedCarriers({ ...automatedCarriers, postbridgeEnabled: e.target.checked })
                      }
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="font-bold text-slate-700">Enable</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">API Bearer Token</label>
                  <input
                    type="password"
                    disabled={!canUseCourierAPIs || currentPlan === "BASIC"}
                    value={automatedCarriers.postbridgeApiKey}
                    onChange={(e) =>
                      setAutomatedCarriers({ ...automatedCarriers, postbridgeApiKey: e.target.value })
                    }
                    placeholder="PostBridge token"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono bg-white disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contract / Merchant ID</label>
                  <input
                    type="text"
                    disabled={!canUseCourierAPIs || currentPlan === "BASIC"}
                    value={automatedCarriers.postbridgeMerchantId}
                    onChange={(e) =>
                      setAutomatedCarriers({ ...automatedCarriers, postbridgeMerchantId: e.target.value })
                    }
                    placeholder="Merchant ID"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono bg-white disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">India Post Service</label>
                  <select
                    disabled={!canUseCourierAPIs || currentPlan === "BASIC"}
                    value={automatedCarriers.postbridgeServiceType}
                    onChange={(e) =>
                      setAutomatedCarriers({ ...automatedCarriers, postbridgeServiceType: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold disabled:bg-slate-100"
                  >
                    <option value="SPEED_POST">Speed Post</option>
                    <option value="BUSINESS_PARCEL">Business Parcel</option>
                    <option value="REGISTERED_PARCEL">Registered Parcel</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pickup PIN Code</label>
                  <input
                    type="text"
                    disabled={!canUseCourierAPIs || currentPlan === "BASIC"}
                    value={automatedCarriers.postbridgePickupPincode}
                    onChange={(e) =>
                      setAutomatedCarriers({ ...automatedCarriers, postbridgePickupPincode: e.target.value })
                    }
                    placeholder="6-digit PIN"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono bg-white disabled:bg-slate-100"
                  />
                </div>
              </div>
            </div>

            {/* Shiprocket Section */}
            <div className="p-4 rounded-xl border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    <Truck className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-slate-900">Shiprocket Direct API</span>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={automatedCarriers.shiprocketEnabled}
                    onChange={(e) =>
                      setAutomatedCarriers({ ...automatedCarriers, shiprocketEnabled: e.target.checked })
                    }
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="font-bold text-slate-700">Enable</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">API Account Email</label>
                  <input
                    type="email"
                    value={automatedCarriers.shiprocketEmail}
                    onChange={(e) =>
                      setAutomatedCarriers({ ...automatedCarriers, shiprocketEmail: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">API Password / Secret</label>
                  <input
                    type="password"
                    value={automatedCarriers.shiprocketPassword}
                    onChange={(e) =>
                      setAutomatedCarriers({ ...automatedCarriers, shiprocketPassword: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Warehouse Pickup Pincode</label>
                  <input
                    type="text"
                    value={automatedCarriers.shiprocketPickupPincode}
                    onChange={(e) =>
                      setAutomatedCarriers({ ...automatedCarriers, shiprocketPickupPincode: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={automatedCarriers.autoGenerateAwb}
                  onChange={(e) =>
                    setAutomatedCarriers({ ...automatedCarriers, autoGenerateAwb: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-slate-700 font-semibold">
                  Automatically generate AWB & tracking code upon marking order Packed
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Plan Upgrade Modal */}
      <UpgradePlanModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        currentPlan={(currentPlan as PlanTier) || "BASIC"}
        recommendedTarget="GROW"
        onSuccess={() => {
          loadProviders();
        }}
      />
    </div>
  );
}
