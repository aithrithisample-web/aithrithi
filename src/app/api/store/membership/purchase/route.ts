export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  CustomerMembershipRecord,
  extractCustomerFromRequest,
  getAllCustomerMemberships,
  getMembershipConfig,
  resolveMembershipBenefits,
  saveAllCustomerMemberships,
  signCustomerCookieToken,
} from "@/lib/membership";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      planId,
      customerName,
      customerEmail,
      customerPhone,
      paymentMethod = "RAZORPAY",
      transactionId,
    } = body || {};

    const config = await getMembershipConfig();
    if (!config.enabled) {
      return NextResponse.json(
        { success: false, error: "Customer membership program is currently disabled." },
        { status: 400 }
      );
    }

    const plan = config.plans.find((p) => p.id === planId && p.isActive);
    if (!plan) {
      return NextResponse.json(
        { success: false, error: "Selected membership plan is unavailable." },
        { status: 404 }
      );
    }

    const sessionCustomer = extractCustomerFromRequest(req);
    let cleanEmail = typeof customerEmail === "string" ? customerEmail.trim().toLowerCase() : "";
    let cleanName = typeof customerName === "string" ? customerName.trim() : "";
    let cleanPhone = typeof customerPhone === "string" ? customerPhone.trim() : "";

    if (sessionCustomer?.id) {
      const dbCust = await prisma.storeCustomer.findUnique({ where: { id: sessionCustomer.id } });
      if (dbCust) {
        if (!cleanEmail) cleanEmail = dbCust.email;
        if (!cleanName) cleanName = dbCust.name;
        if (!cleanPhone) cleanPhone = dbCust.phone || "";
      }
    }

    if (!cleanEmail || !cleanName) {
      return NextResponse.json(
        { success: false, error: "Name and email address are required to activate membership." },
        { status: 400 }
      );
    }

    // Paid plans must include payment confirmation if paid via Razorpay
    if (plan.price > 0 && paymentMethod === "RAZORPAY" && !transactionId) {
      return NextResponse.json(
        { success: false, error: "Payment transaction confirmation is required." },
        { status: 400 }
      );
    }

    const customer = await prisma.storeCustomer.upsert({
      where: { email: cleanEmail },
      update: {
        name: cleanName,
        ...(cleanPhone ? { phone: cleanPhone } : {}),
        isGuest: false,
        lastLoginAt: new Date(),
      },
      create: {
        email: cleanEmail,
        name: cleanName,
        phone: cleanPhone || null,
        isGuest: false,
        lastLoginAt: new Date(),
      },
    });

    const records = await getAllCustomerMemberships();
    const now = Date.now();

    // Mark any prior active membership for this customer as expired/replaced
    const updatedRecords: CustomerMembershipRecord[] = records.map((r) => {
      const sameCustomer =
        r.customerId === customer.id || r.customerEmail?.toLowerCase() === cleanEmail;
      if (sameCustomer && r.status === "ACTIVE") {
        return { ...r, status: "EXPIRED" };
      }
      return r;
    });

    const startIso = new Date(now).toISOString();
    const expiresIso = new Date(now + plan.durationDays * 24 * 60 * 60 * 1000).toISOString();

    const newRecord: CustomerMembershipRecord = {
      id: `mem-${Date.now()}`,
      customerId: customer.id,
      customerEmail: cleanEmail,
      customerName: cleanName,
      customerPhone: cleanPhone || customer.phone || "",
      planId: plan.id,
      planName: plan.name,
      pricePaid: plan.price,
      paymentMethod,
      transactionId: transactionId || `MEM_TXN_${Date.now()}`,
      discountPercent: plan.discountPercent,
      freeShipping: plan.freeShipping,
      prioritySupport: plan.prioritySupport,
      status: "ACTIVE",
      startedAt: startIso,
      expiresAt: expiresIso,
    };

    updatedRecords.unshift(newRecord);
    await saveAllCustomerMemberships(updatedRecords);

    const activeMembership = resolveMembershipBenefits(newRecord, config);
    const token = signCustomerCookieToken({
      id: customer.id,
      email: customer.email,
      name: customer.name,
      isGuest: false,
    });

    const response = NextResponse.json({
      success: true,
      message: `${plan.name} membership activated!`,
      record: newRecord,
      membership: activeMembership,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        isGuest: false,
      },
    });

    response.cookies.set({
      name: "customer_token",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (err: any) {
    console.error("POST /api/store/membership/purchase error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to activate membership." },
      { status: 500 }
    );
  }
}
