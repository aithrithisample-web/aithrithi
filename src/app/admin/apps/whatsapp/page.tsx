"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Save,
  CheckCircle2,
  ExternalLink,
  Send,
  Smartphone,
  Clock,
  FileText,
  AlertCircle,
  Loader2,
  Mail,
} from "lucide-react";

interface WhatsAppEvents {
  orderConfirmation: boolean;
  codConfirmation: boolean;
  trackingAlerts: boolean;
  orderDelivered: boolean;
  adminNewOrderAlert: boolean;
  abandonedRecovery: boolean;
}

interface WhatsAppTemplates {
  orderConfirmation: string;
  shippingAlert: string;
  deliveredAlert: string;
  paymentReminder: string;
  abandonedRecovery: string;
}

interface WhatsAppConfigState {
  enabled: boolean;
  mode: "HYBRID" | "API" | "MANUAL";
  provider: "META" | "AISENSY" | "WATI" | "INTERAKT" | "GUPSHUP" | "CUSTOM_WEBHOOK";
  businessPhone: string;
  merchantAlertPhone: string;
  apiKey: string;
  hasApiKey?: boolean;
  phoneNumberId: string;
  webhookUrl: string;
  campaignPrefix: string;
  events: WhatsAppEvents;
  templates: WhatsAppTemplates;
}

const DEFAULT_CONFIG: WhatsAppConfigState = {
  enabled: true,
  mode: "HYBRID",
  provider: "META",
  businessPhone: "+91 94965 90984",
  merchantAlertPhone: "+91 94965 90984",
  apiKey: "",
  phoneNumberId: "",
  webhookUrl: "",
  campaignPrefix: "",
  events: {
    orderConfirmation: true,
    codConfirmation: true,
    trackingAlerts: true,
    orderDelivered: true,
    adminNewOrderAlert: true,
    abandonedRecovery: true,
  },
  templates: {
    orderConfirmation:
      "Hi {customerName}, thank you for shopping with {storeName}! Your order #{orderNumber} for ₹{total} ({paymentMethod}) is confirmed. We will notify you once dispatched.",
    shippingAlert:
      "Hi {customerName}, your {storeName} order #{orderNumber} has shipped via {courier}! Tracking AWB: {trackingNumber}. Track here: {trackingUrl}",
    deliveredAlert:
      "Hi {customerName}, your {storeName} order #{orderNumber} has been delivered! Thank you for shopping with us.",
    paymentReminder:
      "Hi {customerName}, quick update regarding your {storeName} order #{orderNumber} (₹{total}). Please reply if you need assistance.",
    abandonedRecovery:
      "Hi {customerName}, you left items worth ₹{total} in your {storeName} bag! Complete your order here: {recoveryUrl}",
  },
};

export default function WhatsAppIntegrationPage() {
  const [config, setConfig] = useState<WhatsAppConfigState>(DEFAULT_CONFIG);
  const [logs, setLogs] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error" | "info"; text: string; waUrl?: string } | null>(null);

  // Manual WhatsApp Composer State
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualOrderNo, setManualOrderNo] = useState("");
  const [manualPreset, setManualPreset] = useState<
    "orderConfirmation" | "shippingAlert" | "deliveredAlert" | "paymentReminder" | "custom"
  >("orderConfirmation");
  const [manualMessage, setManualMessage] = useState("");
  const [sendingManualApi, setSendingManualApi] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [waRes, ordRes] = await Promise.all([
        fetch("/api/admin/settings/whatsapp").then((r) => r.json()),
        fetch("/api/admin/orders").then((r) => r.json()).catch(() => ({ success: false })),
      ]);
      if (waRes?.success && waRes.settings) {
        setConfig((prev) => ({
          ...prev,
          ...waRes.settings,
          phoneNumberId: waRes.settings.phoneNumberId || "",
          webhookUrl: waRes.settings.webhookUrl || "",
          campaignPrefix: waRes.settings.campaignPrefix || "",
        }));
      }
      if (waRes?.logs) setLogs(waRes.logs);
      if (ordRes?.success && Array.isArray(ordRes.orders)) {
        setOrders(ordRes.orders);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const applyPresetMessage = (
    presetKey: typeof manualPreset,
    orderObj?: any,
    customPhone?: string,
    customName?: string
  ) => {
    if (presetKey === "custom") return;
    const rawTpl = config.templates[presetKey] || "";
    const ord = orderObj;
    const trackingNumber = ord?.trackingNumber || "Pending";
    const filled = rawTpl
      .replace(/\{customerName\}/g, ord?.customerName || customName || "Customer")
      .replace(/\{storeName\}/g, "Aithrithi")
      .replace(/\{orderNumber\}/g, ord?.orderNumber || manualOrderNo || "—")
      .replace(/\{total\}/g, ord ? Number(ord.total || 0).toLocaleString("en-IN") : "0")
      .replace(/\{paymentMethod\}/g, ord?.paymentMethod || "Online/COD")
      .replace(/\{courier\}/g, ord?.shippingProvider || "Express Courier")
      .replace(/\{trackingNumber\}/g, trackingNumber)
      .replace(
        /\{trackingUrl\}/g,
        ord?.shippingLabelUrl || `https://www.google.com/search?q=${encodeURIComponent(trackingNumber)}`
      );
    setManualMessage(filled);
    if (customPhone !== undefined) setManualPhone(customPhone);
  };

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    const ord = orders.find((o) => o.id === orderId);
    if (ord) {
      setManualPhone(ord.customerPhone || "");
      setManualName(ord.customerName || "");
      setManualOrderNo(ord.orderNumber || "");
      applyPresetMessage(manualPreset, ord, ord.customerPhone || "", ord.customerName || "");
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/settings/whatsapp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setBanner({ type: "success", text: data.message || "WhatsApp automation settings saved!" });
        if (data.settings) {
          setConfig((prev) => ({ ...prev, ...data.settings }));
        }
      } else {
        setBanner({ type: "error", text: data.error || "Failed to save WhatsApp settings." });
      }
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Network error saving settings." });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: config.businessPhone,
          message: `Hello! This is a test message from Aithrithi Store WhatsApp Engine (${config.provider}).`,
          event: "test_message",
          channel: "TEST",
          customSettings: config,
        }),
      });
      const data = await res.json();
      if (data.sentViaApi) {
        setBanner({
          type: "success",
          text: `Automated WhatsApp test message sent to ${config.businessPhone} via ${config.provider}!`,
        });
      } else {
        setBanner({
          type: "info",
          text: data.error || "API token not set — use the direct WhatsApp Web link to send manually.",
          waUrl: data.waUrl,
        });
      }
      loadData();
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Test dispatch failed." });
    } finally {
      setTesting(false);
    }
  };

  const handleManualOpenWhatsApp = async () => {
    if (!manualPhone.trim() || !manualMessage.trim()) {
      setBanner({ type: "error", text: "Enter customer phone number and message first." });
      return;
    }
    const res = await fetch("/api/admin/whatsapp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: manualPhone,
        message: manualMessage,
        event: manualPreset,
        customerName: manualName,
        orderNumber: manualOrderNo,
        channel: "MANUAL_LINK",
      }),
    });
    const data = await res.json();
    if (data.waUrl) {
      window.open(data.waUrl, "_blank", "noopener,noreferrer");
      setBanner({ type: "success", text: `Opened WhatsApp chat for ${manualPhone}.` });
      loadData();
    } else {
      setBanner({ type: "error", text: data.error || "Invalid phone number." });
    }
  };

  const handleSendViaApi = async () => {
    if (!manualPhone.trim() || !manualMessage.trim()) {
      setBanner({ type: "error", text: "Enter customer phone number and message first." });
      return;
    }
    setSendingManualApi(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: manualPhone,
          message: manualMessage,
          event: manualPreset,
          customerName: manualName,
          orderNumber: manualOrderNo,
          channel: "AUTO_API",
        }),
      });
      const data = await res.json();
      if (data.sentViaApi) {
        setBanner({ type: "success", text: `WhatsApp message dispatched via ${config.provider} to ${manualPhone}!` });
      } else {
        setBanner({
          type: "info",
          text: data.error || "API send unavailable — click Open WhatsApp to send manually.",
          waUrl: data.waUrl,
        });
      }
      loadData();
    } finally {
      setSendingManualApi(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 flex items-center justify-center text-slate-500 text-xs font-bold gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
        Loading WhatsApp &amp; Messaging Engine...
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs">
            <Link href="/admin/apps" className="font-semibold text-slate-500 hover:text-slate-800">
              Apps
            </Link>
            <span className="text-slate-300">/</span>
            <span className="font-bold text-slate-700">WhatsApp &amp; Messaging</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0A192F] tracking-tight mt-1 flex items-center gap-2.5">
            <MessageSquare className="w-6 h-6 text-emerald-600" />
            WhatsApp Automation &amp; Manual Dispatch
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Run automated WhatsApp notifications via Business API and send manual 1-click WhatsApp messages anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/settings/notifications"
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5 text-blue-600" />
            <span>Email Automation</span>
          </Link>
          <button
            type="button"
            onClick={handleSendTest}
            disabled={testing}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Send className={`w-3.5 h-3.5 ${testing ? "animate-pulse" : ""}`} />
            <span>{testing ? "Testing..." : "Test Dispatch"}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save Settings"}</span>
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-4 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
            banner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : banner.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : "bg-amber-50 border-amber-200 text-amber-900"
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {banner.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          {banner.waUrl && (
            <a
              href={banner.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold inline-flex items-center gap-1.5 hover:bg-emerald-700"
            >
              <span>Open in WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* MANUAL WHATSAPP COMPOSER */}
      <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-2xs space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-600" />
              Manual WhatsApp Sender (Instant Chat &amp; Follow-up)
            </h2>
            <p className="text-[11px] text-slate-500">
              Send an order confirmation, tracking link, or payment reminder manually via WhatsApp Web / App without requiring paid API credits.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] self-start">
            Manual Option Ready
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Load From Existing Order (Optional)</label>
            <select
              value={selectedOrderId}
              onChange={(e) => handleSelectOrder(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            >
              <option value="">— Select Customer Order —</option>
              {orders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  #{ord.orderNumber} · {ord.customerName} ({ord.customerPhone || "No Phone"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Customer WhatsApp Number *</label>
            <input
              type="tel"
              value={manualPhone}
              onChange={(e) => setManualPhone(e.target.value)}
              placeholder="+91 9496590984"
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Message Template</label>
            <select
              value={manualPreset}
              onChange={(e) => {
                const val = e.target.value as typeof manualPreset;
                setManualPreset(val);
                const ord = orders.find((o) => o.id === selectedOrderId);
                applyPresetMessage(val, ord);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            >
              <option value="orderConfirmation">Order Confirmation</option>
              <option value="shippingAlert">Shipping &amp; Tracking AWB</option>
              <option value="deliveredAlert">Order Delivered Thank You</option>
              <option value="paymentReminder">Payment / Dispatch Reminder</option>
              <option value="custom">Write Custom Message</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Message Preview / Text</label>
          <textarea
            rows={3}
            value={manualMessage}
            onChange={(e) => setManualMessage(e.target.value)}
            placeholder="Select an order and template above, or type your custom WhatsApp message..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleSendViaApi}
            disabled={sendingManualApi}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-blue-600" />
            <span>{sendingManualApi ? "Sending via API..." : "Send via Automated API"}</span>
          </button>
          <button
            type="button"
            onClick={handleManualOpenWhatsApp}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open &amp; Send via WhatsApp (Manual)</span>
          </button>
        </div>
      </div>

      {/* AUTOMATED WHATSAPP BUSINESS API SETTINGS */}
      <form onSubmit={handleSave} className="space-y-6 text-xs">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                WhatsApp Automation Engine &amp; API Credentials
              </h3>
              <p className="text-[11px] text-slate-500">
                Automatically trigger WhatsApp alerts on new orders, shipment AWB updates, and delivery.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-700">
                {config.enabled ? "Automation Active" : "Paused"}
              </span>
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, enabled: !prev.enabled }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.enabled ? "bg-emerald-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    config.enabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Execution Mode</label>
              <select
                value={config.mode}
                onChange={(e) => setConfig({ ...config, mode: e.target.value as any })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="HYBRID">Hybrid (Auto API + Manual Option)</option>
                <option value="API">Automated Business API Only</option>
                <option value="MANUAL">Manual WhatsApp Only (wa.me)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Business API Provider</label>
              <select
                value={config.provider}
                onChange={(e) => setConfig({ ...config, provider: e.target.value as any })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              >
                <option value="META">Meta Official Cloud API</option>
                <option value="AISENSY">AiSensy</option>
                <option value="WATI">Wati.io</option>
                <option value="INTERAKT">Interakt (Jio Haptik)</option>
                <option value="GUPSHUP">Gupshup</option>
                <option value="CUSTOM_WEBHOOK">Custom Webhook URL</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Store WhatsApp Number</label>
              <input
                type="tel"
                value={config.businessPhone}
                onChange={(e) => setConfig({ ...config, businessPhone: e.target.value })}
                placeholder="+91 9496590984"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Merchant New Order Alert Phone</label>
              <input
                type="tel"
                value={config.merchantAlertPhone}
                onChange={(e) => setConfig({ ...config, merchantAlertPhone: e.target.value })}
                placeholder="+91 9496590984"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">API Key / Permanent Access Token</label>
              <input
                type="password"
                value={config.apiKey}
                onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                placeholder="Paste provider API key / token"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            {config.provider === "META" ? (
              <div>
                <label className="block text-slate-700 font-bold mb-1">Meta Phone Number ID</label>
                <input
                  type="text"
                  value={config.phoneNumberId}
                  onChange={(e) => setConfig({ ...config, phoneNumberId: e.target.value })}
                  placeholder="Meta Cloud API Phone Number ID"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            ) : (
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {config.provider === "AISENSY" ? "Campaign Name / Prefix" : "Provider Endpoint / Webhook URL"}
                </label>
                <input
                  type="text"
                  value={config.provider === "AISENSY" ? config.campaignPrefix : config.webhookUrl}
                  onChange={(e) =>
                    config.provider === "AISENSY"
                      ? setConfig({ ...config, campaignPrefix: e.target.value })
                      : setConfig({ ...config, webhookUrl: e.target.value })
                  }
                  placeholder={config.provider === "AISENSY" ? "Campaign name" : "https://..."}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            )}
          </div>
        </div>

        {/* Automated Event Triggers */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-3">
            Automated Notification Triggers
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              {
                key: "orderConfirmation" as const,
                title: "Customer Order Confirmation",
                desc: "Sent automatically upon successful checkout with order number & total.",
              },
              {
                key: "trackingAlerts" as const,
                title: "Shipping & Live AWB Tracking Alert",
                desc: "Sent automatically when an order is marked SHIPPED or tracking AWB is saved.",
              },
              {
                key: "orderDelivered" as const,
                title: "Order Delivered Confirmation",
                desc: "Sent when order status updates to DELIVERED.",
              },
              {
                key: "adminNewOrderAlert" as const,
                title: "Merchant New Sale WhatsApp Alert",
                desc: "Alerts store admin immediately on incoming customer orders.",
              },
              {
                key: "codConfirmation" as const,
                title: "COD Order Verification Trigger",
                desc: "Flag Cash on Delivery orders for verification.",
              },
              {
                key: "abandonedRecovery" as const,
                title: "Abandoned Checkout Recovery Ready",
                desc: "Enable WhatsApp cart recovery links from Abandoned Checkouts.",
              },
            ].map((ev) => (
              <label
                key={ev.key}
                className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={config.events[ev.key]}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      events: { ...prev.events, [ev.key]: e.target.checked },
                    }))
                  }
                  className="mt-0.5 w-4 h-4 accent-emerald-600"
                />
                <div>
                  <strong className="text-slate-900 block font-bold">{ev.title}</strong>
                  <p className="text-slate-500 text-[11px] mt-0.5">{ev.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Editable Templates */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-600" />
            Editable Message Templates
          </h3>
          <p className="text-[11px] text-slate-500">
            Supported placeholders: <code>{"{customerName}"}</code>, <code>{"{storeName}"}</code>,{" "}
            <code>{"{orderNumber}"}</code>, <code>{"{total}"}</code>, <code>{"{courier}"}</code>,{" "}
            <code>{"{trackingNumber}"}</code>, <code>{"{trackingUrl}"}</code>, <code>{"{recoveryUrl}"}</code>
          </p>
          <div className="space-y-3">
            {(
              [
                ["orderConfirmation", "Order Confirmation Template"],
                ["shippingAlert", "Shipping & AWB Tracking Template"],
                ["deliveredAlert", "Order Delivered Template"],
                ["paymentReminder", "Payment / Manual Reminder Template"],
                ["abandonedRecovery", "Abandoned Cart Recovery Template"],
              ] as const
            ).map(([k, label]) => (
              <div key={k}>
                <label className="block font-bold text-slate-700 mb-1">{label}</label>
                <textarea
                  rows={2}
                  value={config.templates[k]}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      templates: { ...prev.templates, [k]: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      </form>

      {/* Real Dispatch History Logs */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-3 text-xs">
        <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-500" />
          Recent WhatsApp Dispatch Log ({logs.length})
        </h3>
        {logs.length === 0 ? (
          <p className="text-slate-400 py-4 text-center">No WhatsApp messages dispatched yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Mode</th>
                  <th className="py-2 px-3">Recipient</th>
                  <th className="py-2 px-3">Event</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.slice(0, 15).map((lg) => (
                  <tr key={lg.id}>
                    <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                      {new Date(lg.timestamp).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2 px-3 font-bold">{lg.channel}</td>
                    <td className="py-2 px-3">{lg.recipient}</td>
                    <td className="py-2 px-3">{lg.event}</td>
                    <td className="py-2 px-3 font-bold">{lg.status}</td>
                    <td className="py-2 px-3 text-slate-500 truncate max-w-xs">{lg.detail || lg.messagePreview}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
