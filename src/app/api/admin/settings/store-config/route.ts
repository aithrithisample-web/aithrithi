export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const key = new URL(req.url).searchParams.get("key");
    if (!key) {
      return NextResponse.json({ success: false, error: "Setting key is required" }, { status: 400 });
    }
    const rec = await prisma.storeSetting.findUnique({ where: { key } });
    let data: any = null;
    if (rec?.value) {
      try {
        data = JSON.parse(rec.value);
      } catch {
        data = rec.value;
      }
    }
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { key, data } = body;
    if (!key || data === undefined) {
      return NextResponse.json({ success: false, error: "Setting key and data are required" }, { status: 400 });
    }
    await prisma.storeSetting.upsert({
      where: { key: String(key) },
      create: { key: String(key), value: JSON.stringify(data) },
      update: { value: JSON.stringify(data) },
    });
    return NextResponse.json({ success: true, message: "Configuration saved to store database." });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
