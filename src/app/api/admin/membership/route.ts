export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  CustomerMembershipRecord,
  getAllCustomerMemberships,
  getMembershipConfig,
  saveAllCustomerMemberships,
  saveMembershipConfig,
} from "@/lib/membership";

export async function GET() {
  try {
    const [config, rawRecords, customers] = await Promise.all([
      getMembershipConfig(),
      getAllCustomerMemberships(),
      prisma.storeCustomer
        .findMany({
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, email: true, phone: true, isGuest: true, createdAt: true },
          take: 200,
        })
        .catch(() => []),
    ]);

    const nowMs = Date.now();
    const records = rawRecords.map((r) => {
      if (r.status === "ACTIVE" && new Date(r.expiresAt).getTime() <= nowMs) {
        return { ...r, status: "EXPIRED" as const };
      }
      return r;
    });

    const activeCount = records.filter((r) => r.status === "ACTIVE").length;
    const totalRevenue = records.reduce((acc, r) => acc + (Number(r.pricePaid) || 0), 0);

    return NextResponse.json({
      success: true,
      config,
      records,
      customers,
      stats: {
        activeMembers: activeCount,
        totalEnrollments: records.length,
        membershipRevenue: totalRevenue,
      },
    });
  } catch (err: any) {
    console.error("GET /api/admin/membership error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const saved = await saveMembershipConfig(body?.config || body);
    return NextResponse.json({
      success: true,
      message: "Membership program rules & tiers saved successfully!",
      config: saved,
    });
  } catch (err: any) {
    console.error("PUT /api/admin/membership error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body || {};
    const [config, records] = await Promise.all([
      getMembershipConfig(),
      getAllCustomerMemberships(),
    ]);

    if (action === "grant") {
      const {
        customerEmail,
        customerName,
        customerPhone,
        planId,
        durationDays,
        discountPercent,
        freeShipping,
        prioritySupport,
        customOfferLabel,
        pricePaid = 0,
      } = body;

      const cleanEmail = String(customerEmail || "").trim().toLowerCase();
      if (!cleanEmail) {
        return NextResponse.json({ success: false, error: "Customer email is required." }, { status: 400 });
      }

      const plan = config.plans.find((p) => p.id === planId) || config.plans[0];
      const cust = await prisma.storeCustomer.upsert({
        where: { email: cleanEmail },
        update: {
          ...(customerName ? { name: String(customerName).trim() } : {}),
          ...(customerPhone ? { phone: String(customerPhone).trim() } : {}),
        },
        create: {
          email: cleanEmail,
          name: String(customerName || cleanEmail.split("@")[0]).trim(),
          phone: customerPhone ? String(customerPhone).trim() : null,
          isGuest: false,
        },
      });

      const days = Math.max(1, Number(durationDays || plan?.durationDays || 90));
      const now = Date.now();
      const nextRecords: CustomerMembershipRecord[] = records.map((r) =>
        (r.customerId === cust.id || r.customerEmail?.toLowerCase() === cleanEmail) && r.status === "ACTIVE"
          ? { ...r, status: "EXPIRED" }
          : r
      );

      const newRecord: CustomerMembershipRecord = {
        id: `mem-${now}`,
        customerId: cust.id,
        customerEmail: cleanEmail,
        customerName: cust.name,
        customerPhone: cust.phone || "",
        planId: plan?.id || "custom-vip",
        planName: plan?.name || "VIP Member",
        pricePaid: Number(pricePaid) || 0,
        paymentMethod: "ADMIN_GRANTED",
        transactionId: `ADMIN_${now}`,
        discountPercent:
          discountPercent !== undefined ? Math.max(0, Number(discountPercent)) : (plan?.discountPercent ?? 10),
        freeShipping: freeShipping !== undefined ? Boolean(freeShipping) : (plan?.freeShipping ?? true),
        prioritySupport: prioritySupport !== undefined ? Boolean(prioritySupport) : (plan?.prioritySupport ?? true),
        customOfferLabel: customOfferLabel ? String(customOfferLabel) : undefined,
        status: "ACTIVE",
        startedAt: new Date(now).toISOString(),
        expiresAt: new Date(now + days * 24 * 60 * 60 * 1000).toISOString(),
      };

      nextRecords.unshift(newRecord);
      await saveAllCustomerMemberships(nextRecords);
      return NextResponse.json({
        success: true,
        message: `Membership granted to ${cust.name}!`,
        records: nextRecords,
      });
    }

    if (action === "update") {
      const { recordId, discountPercent, freeShipping, prioritySupport, customOfferLabel, status, expiresAt } = body;
      const nextRecords = records.map((r) =>
        r.id === recordId
          ? {
              ...r,
              ...(discountPercent !== undefined ? { discountPercent: Math.max(0, Number(discountPercent) || 0) } : {}),
              ...(freeShipping !== undefined ? { freeShipping: Boolean(freeShipping) } : {}),
              ...(prioritySupport !== undefined ? { prioritySupport: Boolean(prioritySupport) } : {}),
              ...(customOfferLabel !== undefined ? { customOfferLabel: String(customOfferLabel) } : {}),
              ...(status ? { status } : {}),
              ...(expiresAt ? { expiresAt } : {}),
            }
          : r
      );
      await saveAllCustomerMemberships(nextRecords);
      return NextResponse.json({ success: true, message: "Member benefits updated.", records: nextRecords });
    }

    if (action === "extend") {
      const { recordId, days = 30 } = body;
      const nextRecords = records.map((r) => {
        if (r.id !== recordId) return r;
        const baseMs = Math.max(Date.now(), new Date(r.expiresAt).getTime() || Date.now());
        return {
          ...r,
          status: "ACTIVE" as const,
          expiresAt: new Date(baseMs + Number(days) * 24 * 60 * 60 * 1000).toISOString(),
        };
      });
      await saveAllCustomerMemberships(nextRecords);
      return NextResponse.json({ success: true, message: `Extended membership by ${days} days.`, records: nextRecords });
    }

    if (action === "revoke") {
      const { recordId } = body;
      const nextRecords = records.map((r) =>
        r.id === recordId ? { ...r, status: "CANCELLED" as const } : r
      );
      await saveAllCustomerMemberships(nextRecords);
      return NextResponse.json({ success: true, message: "Membership cancelled.", records: nextRecords });
    }

    return NextResponse.json({ success: false, error: "Unsupported action." }, { status: 400 });
  } catch (err: any) {
    console.error("POST /api/admin/membership error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
