export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const SETTING_KEY = "draft_orders_json";

async function loadDrafts(): Promise<any[]> {
  try {
    const rec = await prisma.storeSetting.findUnique({ where: { key: SETTING_KEY } });
    if (rec?.value) {
      const parsed = JSON.parse(rec.value);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

async function saveDrafts(list: any[]) {
  await prisma.storeSetting.upsert({
    where: { key: SETTING_KEY },
    create: { key: SETTING_KEY, value: JSON.stringify(list) },
    update: { value: JSON.stringify(list) },
  });
}

export async function GET() {
  const drafts = await loadDrafts();
  return NextResponse.json({ success: true, drafts });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const list = await loadDrafts();
    const items = Array.isArray(body.items) ? body.items : [];
    const total = items.reduce((s: number, it: any) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);

    const newDraft = {
      id: `draft_${Date.now()}`,
      draftNumber: `DRAFT-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: String(body.customerName || "").trim(),
      customerEmail: String(body.customerEmail || "").trim(),
      customerPhone: String(body.customerPhone || "").trim(),
      items,
      total,
      status: "OPEN",
      createdAt: new Date().toISOString(),
      notes: body.notes || "",
    };

    if (!newDraft.customerName || items.length === 0) {
      return NextResponse.json({ success: false, error: "Customer name and item details are required" }, { status: 400 });
    }

    const updated = [newDraft, ...list];
    await saveDrafts(updated);
    return NextResponse.json({ success: true, draft: newDraft, drafts: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, action, status } = body;
    const list = await loadDrafts();
    const draft = list.find((d) => d.id === id);
    if (!draft) return NextResponse.json({ success: false, error: "Draft not found" }, { status: 404 });

    let createdOrder = null;
    if (action === "CONVERT") {
      const orderNumber = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
      createdOrder = await prisma.order.create({
        data: {
          orderNumber,
          customerName: draft.customerName,
          customerEmail: draft.customerEmail || `${(draft.customerPhone || "draft").replace(/[^0-9]/g, "")}@store.local`,
          customerPhone: draft.customerPhone || "",
          shippingAddressJson: JSON.stringify({ fullName: draft.customerName, phone: draft.customerPhone || "" }),
          billingAddressJson: JSON.stringify({ fullName: draft.customerName, phone: draft.customerPhone || "" }),
          subtotal: draft.total,
          discount: 0,
          shippingFee: 0,
          total: draft.total,
          orderStatus: "CONFIRMED",
          paymentMethod: "COD",
          paymentStatus: "PENDING",
          customerNotes: draft.notes || null,
          items: {
            create: (draft.items || []).map((it: any) => ({
              productId: it.productId || "draft_item",
              title: it.title,
              sku: it.sku || `DRF-${Date.now().toString().slice(-4)}`,
              price: Number(it.price) || 0,
              quantity: Math.max(1, Number(it.quantity) || 1),
              total: (Number(it.price) || 0) * Math.max(1, Number(it.quantity) || 1),
            })),
          },
        },
      });
    }

    const nextStatus = action === "CONVERT" ? "COMPLETED" : status || draft.status;
    const updated = list.map((d) => (d.id === id ? { ...d, status: nextStatus } : d));
    await saveDrafts(updated);

    return NextResponse.json({ success: true, drafts: updated, order: createdOrder });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Draft ID required" }, { status: 400 });
  const list = (await loadDrafts()).filter((d) => d.id !== id);
  await saveDrafts(list);
  return NextResponse.json({ success: true, drafts: list });
}
