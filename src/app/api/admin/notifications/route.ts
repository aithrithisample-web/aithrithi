export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const [recentOrders, lowStockProducts] = await Promise.all([
      prisma.order.findMany({
        take: 4,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          total: true,
          paymentMethod: true,
          orderStatus: true,
          createdAt: true,
        },
      }),
      prisma.product.findMany({
        where: { status: "PUBLISHED", stockQuantity: { lte: 5 } },
        take: 3,
        orderBy: { stockQuantity: "asc" },
        select: {
          id: true,
          title: true,
          stockQuantity: true,
        },
      }),
    ]);

    const notifications: Array<{
      id: string;
      title: string;
      desc: string;
      time: string;
      read: boolean;
      href: string;
    }> = [];

    for (const ord of recentOrders) {
      notifications.push({
        id: `ord-${ord.id}`,
        title: `Order #${ord.orderNumber} (${ord.orderStatus})`,
        desc: `${ord.customerName} · ₹${Number(ord.total || 0).toLocaleString("en-IN")} (${ord.paymentMethod})`,
        time: new Date(ord.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        read: ord.orderStatus === "DELIVERED",
        href: "/admin/orders",
      });
    }

    for (const prod of lowStockProducts) {
      notifications.push({
        id: `stk-${prod.id}`,
        title: prod.stockQuantity <= 0 ? "Out of Stock Alert" : "Low Inventory Warning",
        desc: `${prod.title} has ${prod.stockQuantity} unit(s) remaining`,
        time: "Live",
        read: false,
        href: "/admin/inventory",
      });
    }

    return NextResponse.json({ success: true, notifications });
  } catch (err: any) {
    return NextResponse.json({ success: false, notifications: [], error: err.message }, { status: 500 });
  }
}
