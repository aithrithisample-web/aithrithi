export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import {
  getWhatsAppSettings,
  saveWhatsAppSettings,
  getWhatsAppDispatchLogs,
  WhatsAppSettings,
} from "@/lib/whatsapp-service";

export async function GET() {
  try {
    const [settings, logs] = await Promise.all([
      getWhatsAppSettings(),
      getWhatsAppDispatchLogs(),
    ]);

    return NextResponse.json({
      success: true,
      settings: {
        ...settings,
        hasApiKey: Boolean(settings.apiKey),
        apiKey: settings.apiKey ? settings.apiKey.replace(/./g, "•") : "",
      },
      logs,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const current = await getWhatsAppSettings();

    let finalApiKey = current.apiKey;
    if (body.apiKey !== undefined) {
      if (!String(body.apiKey).includes("•")) {
        finalApiKey = String(body.apiKey).trim();
      }
    }

    const payload: WhatsAppSettings = {
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : current.enabled,
      mode: body.mode || current.mode || "HYBRID",
      provider: body.provider || current.provider || "META",
      businessPhone:
        body.businessPhone !== undefined ? String(body.businessPhone).trim() : current.businessPhone,
      merchantAlertPhone:
        body.merchantAlertPhone !== undefined
          ? String(body.merchantAlertPhone).trim()
          : current.merchantAlertPhone,
      apiKey: finalApiKey,
      phoneNumberId:
        body.phoneNumberId !== undefined ? String(body.phoneNumberId).trim() : current.phoneNumberId,
      webhookUrl: body.webhookUrl !== undefined ? String(body.webhookUrl).trim() : current.webhookUrl,
      campaignPrefix:
        body.campaignPrefix !== undefined ? String(body.campaignPrefix).trim() : current.campaignPrefix,
      events: {
        ...current.events,
        ...(body.events || {}),
      },
      templates: {
        ...current.templates,
        ...(body.templates || {}),
      },
    };

    const saved = await saveWhatsAppSettings(payload);

    return NextResponse.json({
      success: true,
      message: "WhatsApp configuration saved successfully!",
      settings: {
        ...saved,
        hasApiKey: Boolean(saved.apiKey),
        apiKey: saved.apiKey ? saved.apiKey.replace(/./g, "•") : "",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
