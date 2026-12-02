export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getStoreLicenseStatus, getStoreBroadcasts } from "@/lib/license-client";

export async function GET() {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const licenseStatus = await getStoreLicenseStatus();

    const [
      broadcasts,
      totalOrders,
      pendingOrders,
      processingOrders,
      completedOrders,
      totalProducts,
      lowStockProducts,
      totalCustomers,
      guestCustomers,
      comboDealsCount,
      totalSalesAgg,
      todaySalesAgg,
      recentOrders,
    ] = await Promise.all([
      getStoreBroadcasts(licenseStatus.plan),
      prisma.order.count(),
      prisma.order.count({ where: { orderStatus: "PENDING" } }),
      prisma.order.count({
        where: { orderStatus: { in: ["CONFIRMED", "PROCESSING", "PACKED"] } },
      }),
      prisma.order.count({ where: { orderStatus: "DELIVERED" } }),
      prisma.product.count(),
      prisma.product.count({
        where: { stockQuantity: { lte: 10 } },
      }),
      prisma.storeCustomer.count(),
      prisma.storeCustomer.count({ where: { isGuest: true } }),
      prisma.product.count({ where: { isComboDeal: true } }),
      prisma.order.aggregate({
        where: { paymentStatus: { in: ["PAID", "PENDING"] } },
        _sum: { total: true },
      }),
      prisma.order.aggregate({
        where: {
          paymentStatus: { in: ["PAID", "PENDING"] },
          createdAt: { gte: startOfToday },
        },
        _sum: { total: true },
      }),
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { items: true },
      }),
    ]);

    const totalSales = totalSalesAgg._sum.total || 0;
    const todaySales = todaySalesAgg._sum.total || 0;
    const aov = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;

    return NextResponse.json({
      success: true,
      license: licenseStatus,
      broadcasts,
      stats: {
        totalOrders,
        totalSales,
        todaySales,
        pendingOrders,
        processingOrders,
        completedOrders,
        totalProducts,
        lowStockProducts,
        totalCustomers,
        guestCustomers,
        comboDealsCount,
        averageOrderValue: aov,
      },
      recentOrders,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
