export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const SETTING_KEY = "gift_cards_json";

async function loadGiftCards(): Promise<any[]> {
  try {
    const rec = await prisma.storeSetting.findUnique({ where: { key: SETTING_KEY } });
    if (rec?.value) {
      const parsed = JSON.parse(rec.value);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

async function saveGiftCards(list: any[]) {
  await prisma.storeSetting.upsert({
    where: { key: SETTING_KEY },
    create: { key: SETTING_KEY, value: JSON.stringify(list) },
    update: { value: JSON.stringify(list) },
  });
}

export async function GET() {
  const giftCards = await loadGiftCards();
  return NextResponse.json({ success: true, giftCards });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const list = await loadGiftCards();
    const val = Math.max(100, Number(body.initialValue) || 1000);
    const code = `AVRO-GIFT-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;

    const newCard = {
      id: `gc_${Date.now()}`,
      code,
      initialValue: val,
      balance: val,
      recipientName: String(body.recipientName || "").trim(),
      recipientEmail: String(body.recipientEmail || "").trim(),
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      status: "ACTIVE",
    };

    if (!newCard.recipientName) {
      return NextResponse.json({ success: false, error: "Recipient name is required" }, { status: 400 });
    }

    const updated = [newCard, ...list];
    await saveGiftCards(updated);
    return NextResponse.json({ success: true, giftCard: newCard, giftCards: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, status } = body;
    const list = await loadGiftCards();
    const updated = list.map((g) => (g.id === id ? { ...g, status } : g));
    await saveGiftCards(updated);
    return NextResponse.json({ success: true, giftCards: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
