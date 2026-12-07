import Stripe from "stripe";
import { env } from "./env";

const stripe = new Stripe(env.STRIPE_SECRET_KEY);

export type StripeCheckoutSession = Stripe.Checkout.Session;
export type StripeWebhookEvent = Stripe.Event;

export type CreateCheckoutSessionInput = {
  orderId: number;
  amountMinorUnits: number;
  email: string;
};

/**
 * Creates an embedded Checkout Session. The whole order is one line item so
 * Stripe charges exactly the gross HUF amount snapshotted on the Order.
 */
export async function createCheckoutSession({
  orderId,
  amountMinorUnits,
  email,
}: CreateCheckoutSessionInput): Promise<StripeCheckoutSession> {
  return await stripe.checkout.sessions.create(
    {
      mode: "payment",
      ui_mode: "elements",
      line_items: [
        {
          price_data: {
            currency: "huf",
            product_data: { name: "Papírsárkány rendelés" },
            unit_amount: amountMinorUnits,
          },
          quantity: 1,
        },
      ],
      customer_email: email,
      client_reference_id: String(orderId),
      metadata: { orderId: String(orderId) },
      payment_intent_data: { metadata: { orderId: String(orderId) } },
      return_url: `${env.SITE_URL}/sikeres-rendeles?session_id={CHECKOUT_SESSION_ID}`,
    },
    { idempotencyKey: `order-${orderId}` },
  );
}

export async function retrieveCheckoutSession(
  sessionId: string,
): Promise<StripeCheckoutSession> {
  return await stripe.checkout.sessions.retrieve(sessionId);
}

/**
 * Uses Stripe's official signature verification, including its default
 * timestamp tolerance, against the raw, unparsed request body.
 */
export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret = env.STRIPE_WEBHOOK_SECRET,
): boolean {
  try {
    stripe.webhooks.constructEvent(rawBody, signatureHeader ?? "", secret);
    return true;
  } catch {
    return false;
  }
}
