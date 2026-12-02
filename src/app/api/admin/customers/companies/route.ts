export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { enforceApiFeatureAccess } from "@/lib/permissions";

const SETTING_KEY = "b2b_companies_json";

async function loadCompanies(): Promise<any[]> {
  try {
    const rec = await prisma.storeSetting.findUnique({ where: { key: SETTING_KEY } });
    if (rec?.value) {
      const parsed = JSON.parse(rec.value);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

async function saveCompanies(list: any[]) {
  await prisma.storeSetting.upsert({
    where: { key: SETTING_KEY },
    create: { key: SETTING_KEY, value: JSON.stringify(list) },
    update: { value: JSON.stringify(list) },
  });
}

export async function GET() {
  const guard = await enforceApiFeatureAccess("b2bCommerce");
  if (!guard.allowed) return guard.response;

  const companies = await loadCompanies();
  return NextResponse.json({
    success: true,
    companies,
  });
}

export async function POST(req: NextRequest) {
  const guard = await enforceApiFeatureAccess("b2bCommerce");
  if (!guard.allowed) return guard.response;

  try {
    const body = await req.json();
    const list = await loadCompanies();
    const newCompany = {
      id: body.id || `comp_${Date.now()}`,
      name: String(body.name || "").trim(),
      gstin: String(body.gstin || "").trim().toUpperCase(),
      contactPerson: String(body.contactPerson || "").trim(),
      email: String(body.email || "").trim(),
      phone: String(body.phone || "").trim(),
      pricingTier: body.pricingTier || "Standard B2B",
      paymentTerms: body.paymentTerms || "NET_30",
      creditLimit: Number(body.creditLimit) || 0,
      totalSpent: Number(body.totalSpent) || 0,
      status: body.status || "ACTIVE",
    };

    if (!newCompany.name) {
      return NextResponse.json({ success: false, error: "Company name is required" }, { status: 400 });
    }

    const updated = body.id
      ? list.map((c) => (c.id === body.id ? { ...c, ...newCompany } : c))
      : [newCompany, ...list];

    await saveCompanies(updated);
    return NextResponse.json({ success: true, company: newCompany, companies: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await enforceApiFeatureAccess("b2bCommerce");
  if (!guard.allowed) return guard.response;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Company ID required" }, { status: 400 });
  const list = (await loadCompanies()).filter((c) => c.id !== id);
  await saveCompanies(list);
  return NextResponse.json({ success: true, companies: list });
}
