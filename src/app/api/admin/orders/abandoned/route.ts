export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmail, getEmailSettings } from "@/lib/email-service";
import { dispatchWhatsAppViaApi, buildManualWhatsAppUrl, getWhatsAppSettings, formatWhatsAppTemplate } from "@/lib/whatsapp-service";
import { getCachedStoreTheme } from "@/lib/theme-cache";

const SETTING_KEY = "abandoned_checkouts_json";

async function loadAbandoned(): Promise<any[]> {
  try {
    const rec = await prisma.storeSetting.findUnique({ where: { key: SETTING_KEY } });
    if (rec?.value) {
      const parsed = JSON.parse(rec.value);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

async function saveAbandoned(list: any[]) {
  await prisma.storeSetting.upsert({
    where: { key: SETTING_KEY },
    create: { key: SETTING_KEY, value: JSON.stringify(list) },
    update: { value: JSON.stringify(list) },
  });
}

export async function GET() {
  const checkouts = await loadAbandoned();
  return NextResponse.json({ success: true, checkouts });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, channel, manual = false } = body;
    const list = await loadAbandoned();
    const entry = list.find((c) => c.id === id);
    if (!entry) return NextResponse.json({ success: false, error: "Abandoned checkout not found" }, { status: 404 });

    const theme = await getCachedStoreTheme().catch(() => null);
    const storeName = theme?.brandName || "Aithrithi";
    let waUrl = "";

    if (channel === "WHATSAPP") {
      const waSettings = await getWhatsAppSettings();
      const msg = formatWhatsAppTemplate(waSettings.templates.abandonedRecovery, {
        customerName: entry.customerName || "Customer",
        storeName,
        total: Number(entry.totalValue || 0).toLocaleString("en-IN"),
        recoveryUrl: entry.recoveryUrl || "/checkout",
      });
      waUrl = buildManualWhatsAppUrl(entry.customerPhone, msg);
      if (!manual) {
        await dispatchWhatsAppViaApi({
          phone: entry.customerPhone,
          message: msg,
          event: "abandoned_recovery",
          customerName: entry.customerName,
          channel: "AUTO_API",
        });
      } else {
        await dispatchWhatsAppViaApi({
          phone: entry.customerPhone,
          message: msg,
          event: "abandoned_recovery",
          customerName: entry.customerName,
          channel: "MANUAL_LINK",
        });
      }
    } else if (channel === "EMAIL") {
      const emailCfg = await getEmailSettings();
      if (!emailCfg.enabled || !emailCfg.senderEmail) {
        return NextResponse.json(
          { success: false, error: "Configure Email Automation credentials first in Settings > Email Automation." },
          { status: 400 }
        );
      }
      const res = await sendEmail({
        to: entry.customerEmail,
        subject: `Complete your order at ${storeName}`,
        html: `<p>Hi ${entry.customerName},</p><p>You left items worth ₹${Number(entry.totalValue || 0).toLocaleString("en-IN")} in your bag at ${storeName}.</p><p><a href="${entry.recoveryUrl}">Resume your checkout</a></p>`,
      });
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error || "Failed to dispatch email" }, { status: 400 });
      }
    }

    const updated = list.map((c) => (c.id === id ? { ...c, recoveryStatus: "EMAIL_SENT" } : c));
    await saveAbandoned(updated);

    return NextResponse.json({ success: true, checkouts: updated, waUrl });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
