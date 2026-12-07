import { NextResponse } from "next/server";
import prisma from "~/lib/prisma";
import { retrieveCheckoutSession } from "~/lib/stripe";

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("session_id");

  if (!sessionId) {
    return NextResponse.json({ error: "Missing session_id" }, { status: 400 });
  }

  try {
    const session = await retrieveCheckoutSession(sessionId);
    const order = await prisma.order.findUnique({
      where: { stripeSessionId: session.id },
      select: {
        id: true,
        status: true,
        invoiceNumber: true,
        totalPrice: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({
      orderId: order.id,
      status: order.status,
      invoiceNumber: order.invoiceNumber,
      totalPrice: order.totalPrice,
      paymentStatus: session.payment_status,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to load order status" },
      { status: 500 },
    );
  }
}
