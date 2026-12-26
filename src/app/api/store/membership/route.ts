export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import {
  extractCustomerFromRequest,
  findActiveMembershipForCustomer,
  getMembershipConfig,
} from "@/lib/membership";

export async function GET(req: NextRequest) {
  try {
    const config = await getMembershipConfig();
    const sessionCustomer = extractCustomerFromRequest(req);
    const emailParam = req.nextUrl.searchParams.get("email");

    const activeMembership = await findActiveMembershipForCustomer({
      customerId: sessionCustomer?.id,
      email: sessionCustomer?.email || emailParam,
    });

    return NextResponse.json({
      success: true,
      config: {
        ...config,
        plans: config.plans.filter((p) => p.isActive),
      },
      activeMembership,
    });
  } catch (err: any) {
    console.error("GET /api/store/membership error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to load membership." },
      { status: 500 }
    );
  }
}
