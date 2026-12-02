export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const SETTING_KEY = "customer_segments_json";

export async function GET() {
  try {
    const [customers, customRec] = await Promise.all([
      prisma.storeCustomer.findMany({
        include: {
          orders: { select: { total: true, createdAt: true } },
        },
      }),
      prisma.storeSetting.findUnique({ where: { key: SETTING_KEY } }).catch(() => null),
    ]);

    const sixtyDaysAgo = Date.now() - 60 * 86400000;
    const thirtyDaysAgo = Date.now() - 30 * 86400000;

    const stats = customers.map((c) => {
      const spend = c.orders.reduce((acc, o) => acc + (Number(o.total) || 0), 0);
      const count = c.orders.length;
      const lastOrderTs =
        count > 0 ? Math.max(...c.orders.map((o) => new Date(o.createdAt).getTime())) : 0;
      return {
        id: c.id,
        isGuest: c.isGuest,
        spend,
        count,
        lastOrderTs,
        createdAtTs: new Date(c.createdAt).getTime(),
      };
    });

    const summarize = (arr: typeof stats) => {
      const totalRevenue = arr.reduce((s, x) => s + x.spend, 0);
      const totalOrders = arr.reduce((s, x) => s + x.count, 0);
      return {
        customerCount: arr.length,
        totalRevenue,
        avgOrderValue: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
      };
    };

    const vip = stats.filter((s) => s.spend >= 10000);
    const repeat = stats.filter((s) => s.count >= 2);
    const lapsed = stats.filter((s) => s.count > 0 && s.lastOrderTs < sixtyDaysAgo);
    const recentFirstTime = stats.filter((s) => s.count === 1 && s.createdAtTs >= thirtyDaysAgo);

    const liveSegments = [
      {
        id: "seg_vip",
        name: "VIP Top Spenders",
        description: "Shoppers with lifetime spend exceeding ₹10,000.",
        criteria: "Total Spend ≥ ₹10,000",
        tag: "VIP",
        ...summarize(vip),
      },
      {
        id: "seg_repeat",
        name: "Repeat Buyers",
        description: "Customers who have placed 2 or more orders.",
        criteria: "Orders Count ≥ 2",
        tag: "REPEAT",
        ...summarize(repeat),
      },
      {
        id: "seg_lapsed",
        name: "Inactive (60+ Days)",
        description: "Past buyers with no orders in the last 60 days.",
        criteria: "Last Order > 60 days ago",
        tag: "WIN_BACK",
        ...summarize(lapsed),
      },
      {
        id: "seg_recent",
        name: "Recent First-Time Buyers",
        description: "Shoppers who placed their first order in the last 30 days.",
        criteria: "Orders Count = 1 & Joined ≤ 30 days",
        tag: "NEW",
        ...summarize(recentFirstTime),
      },
    ];

    let customSegments: any[] = [];
    if (customRec?.value) {
      try {
        const parsed = JSON.parse(customRec.value);
        if (Array.isArray(parsed)) customSegments = parsed;
      } catch {}
    }

    return NextResponse.json({
      success: true,
      segments: [...customSegments, ...liveSegments],
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, segments: [], error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rec = await prisma.storeSetting.findUnique({ where: { key: SETTING_KEY } });
    let list: any[] = [];
    if (rec?.value) {
      try {
        const parsed = JSON.parse(rec.value);
        if (Array.isArray(parsed)) list = parsed;
      } catch {}
    }

    const newSeg = {
      id: `seg_custom_${Date.now()}`,
      name: String(body.name || "").trim(),
      description: String(body.description || "Custom customer segment rule.").trim(),
      criteria: String(body.criteria || "Custom Rule").trim(),
      customerCount: 0,
      totalRevenue: 0,
      avgOrderValue: 0,
      tag: String(body.tag || "CUSTOM").trim().toUpperCase(),
    };

    if (!newSeg.name) {
      return NextResponse.json({ success: false, error: "Segment name required" }, { status: 400 });
    }

    const updated = [newSeg, ...list];
    await prisma.storeSetting.upsert({
      where: { key: SETTING_KEY },
      create: { key: SETTING_KEY, value: JSON.stringify(updated) },
      update: { value: JSON.stringify(updated) },
    });

    return NextResponse.json({ success: true, segment: newSeg });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
