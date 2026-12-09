import prisma from "@/lib/prisma";
import { getCachedStoreTheme } from "@/lib/theme-cache";

export type WhatsAppProvider =
  | "META"
  | "AISENSY"
  | "WATI"
  | "INTERAKT"
  | "GUPSHUP"
  | "CUSTOM_WEBHOOK";

export interface WhatsAppSettings {
  enabled: boolean;
  mode: "HYBRID" | "API" | "MANUAL";
  provider: WhatsAppProvider;
  businessPhone: string;
  merchantAlertPhone: string;
  apiKey: string;
  phoneNumberId?: string;
  webhookUrl?: string;
  campaignPrefix?: string;
  events: {
    orderConfirmation: boolean;
    codConfirmation: boolean;
    trackingAlerts: boolean;
    orderDelivered: boolean;
    adminNewOrderAlert: boolean;
    abandonedRecovery: boolean;
  };
  templates: {
    orderConfirmation: string;
    shippingAlert: string;
    deliveredAlert: string;
    paymentReminder: string;
    abandonedRecovery: string;
  };
}

export interface WhatsAppDispatchLog {
  id: string;
  timestamp: string;
  channel: "AUTO_API" | "MANUAL_LINK" | "TEST";
  event: string;
  recipient: string;
  orderNumber?: string;
  messagePreview: string;
  status: "SENT" | "MANUAL_OPENED" | "SKIPPED_NO_API_KEY" | "FAILED";
  detail?: string;
}

const SETTINGS_KEY = "whatsapp_automation";
const LOGS_KEY = "whatsapp_dispatch_logs";

export const DEFAULT_WHATSAPP_SETTINGS: WhatsAppSettings = {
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

let cachedWhatsAppSettings: WhatsAppSettings | null = null;
let cachedWhatsAppTs = 0;

export function invalidateWhatsAppSettingsCache() {
  cachedWhatsAppSettings = null;
  cachedWhatsAppTs = 0;
}

export function normalizeWhatsAppPhone(phone?: string | null): string {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export function formatWhatsAppTemplate(
  template: string,
  vars: Record<string, string | number | undefined | null>
): string {
  let out = template || "";
  for (const [k, v] of Object.entries(vars)) {
    out = out.replace(new RegExp(`\\{${k}\\}`, "g"), v !== undefined && v !== null ? String(v) : "");
  }
  return out;
}

export function buildManualWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export async function getWhatsAppSettings(): Promise<WhatsAppSettings> {
  const now = Date.now();
  if (cachedWhatsAppSettings && now - cachedWhatsAppTs < 30000) {
    return cachedWhatsAppSettings;
  }

  try {
    const rec = await prisma.storeSetting.findUnique({ where: { key: SETTINGS_KEY } });
    if (!rec?.value) {
      cachedWhatsAppSettings = { ...DEFAULT_WHATSAPP_SETTINGS };
      cachedWhatsAppTs = now;
      return cachedWhatsAppSettings;
    }

    const parsed = JSON.parse(rec.value);
    const merged: WhatsAppSettings = {
      ...DEFAULT_WHATSAPP_SETTINGS,
      ...parsed,
      events: {
        ...DEFAULT_WHATSAPP_SETTINGS.events,
        ...(parsed.events || {}),
      },
      templates: {
        ...DEFAULT_WHATSAPP_SETTINGS.templates,
        ...(parsed.templates || {}),
      },
    };
    cachedWhatsAppSettings = merged;
    cachedWhatsAppTs = now;
    return merged;
  } catch {
    return { ...DEFAULT_WHATSAPP_SETTINGS };
  }
}

export async function saveWhatsAppSettings(partial: Partial<WhatsAppSettings>): Promise<WhatsAppSettings> {
  const current = await getWhatsAppSettings();
  const updated: WhatsAppSettings = {
    ...current,
    ...partial,
    events: {
      ...current.events,
      ...(partial.events || {}),
    },
    templates: {
      ...current.templates,
      ...(partial.templates || {}),
    },
  };

  await prisma.storeSetting.upsert({
    where: { key: SETTINGS_KEY },
    create: { key: SETTINGS_KEY, value: JSON.stringify(updated) },
    update: { value: JSON.stringify(updated) },
  });
  invalidateWhatsAppSettingsCache();
  return updated;
}

export async function getWhatsAppDispatchLogs(): Promise<WhatsAppDispatchLog[]> {
  try {
    const rec = await prisma.storeSetting.findUnique({ where: { key: LOGS_KEY } });
    if (rec?.value) {
      const parsed = JSON.parse(rec.value);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

export async function appendWhatsAppDispatchLog(entry: Omit<WhatsAppDispatchLog, "id" | "timestamp">) {
  try {
    const logs = await getWhatsAppDispatchLogs();
    const next: WhatsAppDispatchLog[] = [
      {
        ...entry,
        id: `wa_log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        messagePreview: entry.messagePreview.slice(0, 180),
      },
      ...logs,
    ].slice(0, 50);

    await prisma.storeSetting.upsert({
      where: { key: LOGS_KEY },
      create: { key: LOGS_KEY, value: JSON.stringify(next) },
      update: { value: JSON.stringify(next) },
    });
  } catch {}
}

export async function dispatchWhatsAppViaApi({
  phone,
  message,
  event,
  customerName,
  orderNumber,
  channel = "AUTO_API",
  customSettings,
}: {
  phone: string;
  message: string;
  event: string;
  customerName?: string;
  orderNumber?: string;
  channel?: "AUTO_API" | "MANUAL_LINK" | "TEST";
  customSettings?: Partial<WhatsAppSettings>;
}): Promise<{
  success: boolean;
  sentViaApi: boolean;
  waUrl: string;
  error?: string;
}> {
  const stored = await getWhatsAppSettings();
  const settings: WhatsAppSettings = {
    ...stored,
    ...(customSettings || {}),
  };

  const normalized = normalizeWhatsAppPhone(phone);
  const waUrl = buildManualWhatsAppUrl(normalized || settings.businessPhone, message);

  if (!normalized) {
    return {
      success: false,
      sentViaApi: false,
      waUrl,
      error: "Valid customer phone number is required for WhatsApp dispatch.",
    };
  }

  if (channel === "MANUAL_LINK" || settings.mode === "MANUAL") {
    await appendWhatsAppDispatchLog({
      channel: "MANUAL_LINK",
      event,
      recipient: normalized,
      orderNumber,
      messagePreview: message,
      status: "MANUAL_OPENED",
      detail: "Generated direct WhatsApp Web / App link",
    });
    return { success: true, sentViaApi: false, waUrl };
  }

  if (!settings.enabled) {
    return {
      success: false,
      sentViaApi: false,
      waUrl,
      error: "WhatsApp automation is currently paused.",
    };
  }

  const hasApiCreds =
    settings.provider === "CUSTOM_WEBHOOK"
      ? Boolean(settings.webhookUrl?.trim())
      : settings.provider === "META"
      ? Boolean(settings.apiKey?.trim() && settings.phoneNumberId?.trim())
      : Boolean(settings.apiKey?.trim());

  if (!hasApiCreds) {
    await appendWhatsAppDispatchLog({
      channel,
      event,
      recipient: normalized,
      orderNumber,
      messagePreview: message,
      status: "SKIPPED_NO_API_KEY",
      detail: "No Business API token configured; manual wa.me link ready.",
    });
    return {
      success: false,
      sentViaApi: false,
      waUrl,
      error: "WhatsApp Business API credentials not configured. You can use Manual WhatsApp (wa.me) immediately.",
    };
  }

  try {
    let res: Response;
    const apiKey = settings.apiKey.trim();

    if (settings.provider === "META") {
      res = await fetch(
        `https://graph.facebook.com/v20.0/${settings.phoneNumberId!.trim()}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: normalized,
            type: "text",
            text: { preview_url: false, body: message },
          }),
        }
      );
    } else if (settings.provider === "AISENSY") {
      res = await fetch("https://backend.aisensy.com/campaign/t1/api/v2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey,
          campaignName: settings.campaignPrefix?.trim() || event,
          destination: `+${normalized}`,
          userName: customerName || "Customer",
          templateParams: [message],
        }),
      });
    } else if (settings.provider === "INTERAKT") {
      const countryCode = normalized.startsWith("91") && normalized.length === 12 ? "+91" : "+";
      const localNum = normalized.startsWith("91") && normalized.length === 12 ? normalized.slice(2) : normalized;
      res = await fetch("https://api.interakt.ai/v1/public/message/", {
        method: "POST",
        headers: {
          Authorization: `Basic ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          countryCode,
          phoneNumber: localNum,
          callbackData: orderNumber || event,
          type: "Text",
          data: { message },
        }),
      });
    } else if (settings.provider === "WATI" && settings.webhookUrl?.trim()) {
      const base = settings.webhookUrl.trim().replace(/\/+$/, "");
      res = await fetch(`${base}/api/v1/sendSessionMessage/${normalized}?messageText=${encodeURIComponent(message)}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
      });
    } else if (settings.provider === "GUPSHUP") {
      res = await fetch("https://api.gupshup.io/wa/api/v1/msg", {
        method: "POST",
        headers: {
          apikey: apiKey,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          channel: "whatsapp",
          source: normalizeWhatsAppPhone(settings.businessPhone),
          destination: normalized,
          message: JSON.stringify({ type: "text", text: message }),
        }),
      });
    } else if (settings.webhookUrl?.trim()) {
      res = await fetch(settings.webhookUrl.trim(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({
          event,
          phone: `+${normalized}`,
          customerName,
          orderNumber,
          message,
          timestamp: new Date().toISOString(),
        }),
      });
    } else {
      throw new Error("Provider endpoint or webhook URL missing.");
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`Provider HTTP ${res.status}: ${errText.slice(0, 140)}`);
    }

    await appendWhatsAppDispatchLog({
      channel,
      event,
      recipient: normalized,
      orderNumber,
      messagePreview: message,
      status: "SENT",
      detail: `Delivered via ${settings.provider}`,
    });

    return { success: true, sentViaApi: true, waUrl };
  } catch (err: any) {
    const msg = err?.message || "WhatsApp API dispatch failed.";
    await appendWhatsAppDispatchLog({
      channel,
      event,
      recipient: normalized,
      orderNumber,
      messagePreview: message,
      status: "FAILED",
      detail: msg,
    });
    return { success: false, sentViaApi: false, waUrl, error: msg };
  }
}

export async function sendOrderConfirmationWhatsApp(order: any) {
  try {
    const settings = await getWhatsAppSettings();
    if (!settings.enabled || !settings.events.orderConfirmation || !order?.customerPhone) return;
    const theme = await getCachedStoreTheme().catch(() => null);
    const storeName = theme?.brandName || "Aithrithi";
    const msg = formatWhatsAppTemplate(settings.templates.orderConfirmation, {
      customerName: order.customerName || "Customer",
      storeName,
      orderNumber: order.orderNumber,
      total: Number(order.total || 0).toLocaleString("en-IN"),
      paymentMethod: order.paymentMethod || "COD",
    });
    await dispatchWhatsAppViaApi({
      phone: order.customerPhone,
      message: msg,
      event: "order_confirmation",
      customerName: order.customerName,
      orderNumber: order.orderNumber,
    });
  } catch {}
}

export async function sendMerchantNewOrderAlertWhatsApp(order: any) {
  try {
    const settings = await getWhatsAppSettings();
    const target = settings.merchantAlertPhone || settings.businessPhone;
    if (!settings.enabled || !settings.events.adminNewOrderAlert || !target) return;
    const theme = await getCachedStoreTheme().catch(() => null);
    const storeName = theme?.brandName || "Aithrithi";
    const msg = `New ${storeName} Order #${order.orderNumber}! Customer: ${order.customerName} (${order.customerPhone || "N/A"}). Total: ₹${Number(order.total || 0).toLocaleString("en-IN")} (${order.paymentMethod}).`;
    await dispatchWhatsAppViaApi({
      phone: target,
      message: msg,
      event: "merchant_new_order_alert",
      customerName: order.customerName,
      orderNumber: order.orderNumber,
    });
  } catch {}
}

export async function sendOrderShippedWhatsApp(order: any) {
  try {
    const settings = await getWhatsAppSettings();
    if (!settings.enabled || !settings.events.trackingAlerts || !order?.customerPhone) return;
    const theme = await getCachedStoreTheme().catch(() => null);
    const storeName = theme?.brandName || "Aithrithi";
    const trackingNumber = order.trackingNumber || "In Transit";
    const courier = order.shippingProvider || "Express Courier";
    const trackingUrl =
      order.shippingLabelUrl ||
      (courier.toUpperCase() === "POSTBRIDGE"
        ? `https://postbridge.in/track?id=${encodeURIComponent(trackingNumber)}`
        : `https://www.google.com/search?q=${encodeURIComponent(trackingNumber)}`);
    const msg = formatWhatsAppTemplate(settings.templates.shippingAlert, {
      customerName: order.customerName || "Customer",
      storeName,
      orderNumber: order.orderNumber,
      courier,
      trackingNumber,
      trackingUrl,
    });
    await dispatchWhatsAppViaApi({
      phone: order.customerPhone,
      message: msg,
      event: "order_shipped",
      customerName: order.customerName,
      orderNumber: order.orderNumber,
    });
  } catch {}
}

export async function sendOrderDeliveredWhatsApp(order: any) {
  try {
    const settings = await getWhatsAppSettings();
    if (!settings.enabled || !settings.events.orderDelivered || !order?.customerPhone) return;
    const theme = await getCachedStoreTheme().catch(() => null);
    const storeName = theme?.brandName || "Aithrithi";
    const msg = formatWhatsAppTemplate(settings.templates.deliveredAlert, {
      customerName: order.customerName || "Customer",
      storeName,
      orderNumber: order.orderNumber,
    });
    await dispatchWhatsAppViaApi({
      phone: order.customerPhone,
      message: msg,
      event: "order_delivered",
      customerName: order.customerName,
      orderNumber: order.orderNumber,
    });
  } catch {}
}
