import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { fulfilPaidOrder } from "~/lib/fulfilment";
import { toStripeMinorUnits } from "~/lib/money";
import prisma from "~/lib/prisma";
import {
  type StripeWebhookEvent,
  verifyStripeWebhookSignature,
} from "~/lib/stripe";

const PAID_EVENTS = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);

export async function POST(request: Request) {
  const rawBody = await request.text();

  if (
    !verifyStripeWebhookSignature(
      rawBody,
      request.headers.get("stripe-signature"),
    )
  ) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: StripeWebhookEvent;
  try {
    event = JSON.parse(rawBody) as StripeWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!PAID_EVENTS.has(event.type)) {
    return NextResponse.json({ received: true });
  }

  const session = event.data?.object as Stripe.Checkout.Session | undefined;
  if (
    !session ||
    session.object !== "checkout.session" ||
    session.payment_status !== "paid"
  ) {
    return NextResponse.json({ received: true });
  }

  const orderId = Number(
    session.metadata?.orderId ?? session.client_reference_id,
  );
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "Missing order id" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });

  if (
    !order ||
    order.stripeSessionId !== session.id ||
    order.totalPrice === null ||
    order.currency !== "HUF" ||
    session.currency?.toLowerCase() !== "huf" ||
    session.amount_total !== toStripeMinorUnits(order.totalPrice)
  ) {
    return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
  }

  await fulfilPaidOrder(orderId);

  return NextResponse.json({ received: true });
}
