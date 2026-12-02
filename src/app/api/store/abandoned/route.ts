export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const SETTING_KEY = "abandoned_checkouts_json";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { checkoutToken, customerName, customerEmail, customerPhone, items, totalValue } = body;

    if (!customerEmail && !customerPhone) {
      return NextResponse.json({ success: false, skipped: true });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, skipped: true });
    }

    const rec = await prisma.storeSetting.findUnique({ where: { key: SETTING_KEY } });
    let list: any[] = [];
    if (rec?.value) {
      try {
        const parsed = JSON.parse(rec.value);
        if (Array.isArray(parsed)) list = parsed;
      } catch {}
    }

    const token = checkoutToken || `CHK-${Math.floor(10000 + Math.random() * 90000)}`;
    const origin = req.headers.get("origin") || "";
    const entry = {
      id: `abn_${token}`,
      checkoutToken: token,
      customerName: String(customerName || "Shopper").trim(),
      customerEmail: String(customerEmail || "").trim(),
      customerPhone: String(customerPhone || "").trim(),
      items: items.map((it: any) => ({
        title: it.title,
        quantity: Number(it.quantity) || 1,
        price: Number(it.price) || 0,
      })),
      totalValue: Number(totalValue) || 0,
      abandonedAt: new Date().toISOString(),
      recoveryStatus: "NOT_SENT",
      recoveryUrl: `${origin}/checkout?recover=${encodeURIComponent(token)}`,
    };

    const existingIdx = list.findIndex(
      (c) =>
        c.checkoutToken === token ||
        (entry.customerEmail && c.customerEmail === entry.customerEmail && c.recoveryStatus !== "RECOVERED")
    );

    if (existingIdx >= 0) {
      list[existingIdx] = { ...list[existingIdx], ...entry, recoveryStatus: list[existingIdx].recoveryStatus };
    } else {
      list.unshift(entry);
    }

    list = list.slice(0, 100);

    await prisma.storeSetting.upsert({
      where: { key: SETTING_KEY },
      create: { key: SETTING_KEY, value: JSON.stringify(list) },
      update: { value: JSON.stringify(list) },
    });

    return NextResponse.json({ success: true, checkoutToken: token });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const token = new URL(req.url).searchParams.get("token");
    const email = new URL(req.url).searchParams.get("email");
    const rec = await prisma.storeSetting.findUnique({ where: { key: SETTING_KEY } });
    if (!rec?.value) return NextResponse.json({ success: true });

    let list: any[] = [];
    try {
      const parsed = JSON.parse(rec.value);
      if (Array.isArray(parsed)) list = parsed;
    } catch {}

    const updated = list.map((c) =>
      (token && c.checkoutToken === token) || (email && c.customerEmail === email)
        ? { ...c, recoveryStatus: "RECOVERED" }
        : c
    );

    await prisma.storeSetting.update({
      where: { key: SETTING_KEY },
      data: { value: JSON.stringify(updated) },
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
