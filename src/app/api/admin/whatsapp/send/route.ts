export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { dispatchWhatsAppViaApi } from "@/lib/whatsapp-service";
import { sendOrderConfirmationEmail, sendOrderShippedEmail, sendOrderDeliveredEmail } from "@/lib/email-service";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      phone,
      message,
      event = "manual_dispatch",
      customerName,
      orderId,
      orderNumber,
      channel = "AUTO_API",
      emailEvent,
      customSettings,
    } = body;

    if (emailEvent && orderId) {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!order) {
        return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
      }
      if (emailEvent === "SHIPPED") {
        await sendOrderShippedEmail(order);
      } else if (emailEvent === "DELIVERED") {
        await sendOrderDeliveredEmail(order);
      } else {
        await sendOrderConfirmationEmail(order);
      }
      return NextResponse.json({ success: true, message: `Email notification dispatched to ${order.customerEmail}` });
    }

    if (!phone || !message) {
      return NextResponse.json(
        { success: false, error: "Phone number and message are required." },
        { status: 400 }
      );
    }

    const result = await dispatchWhatsAppViaApi({
      phone,
      message,
      event,
      customerName,
      orderNumber,
      channel,
      customSettings,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
