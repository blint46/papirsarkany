import { expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSession: vi.fn(),
  retrieveSession: vi.fn(),
  constructEvent: vi.fn(),
}));

vi.mock("~/lib/env", () => ({
  env: {
    SITE_URL: "https://papirsarkany.test",
    STRIPE_SECRET_KEY: "sk_test_mock",
    STRIPE_WEBHOOK_SECRET: "whsec_test",
  },
}));

vi.mock("stripe", () => ({
  default: class {
    checkout = {
      sessions: {
        create: mocks.createSession,
        retrieve: mocks.retrieveSession,
      },
    };
    webhooks = { constructEvent: mocks.constructEvent };
  },
}));

import {
  createCheckoutSession,
  retrieveCheckoutSession,
  verifyStripeWebhookSignature,
} from "~/lib/stripe";

test("createCheckoutSession uses the Stripe SDK with minor units and an idempotency key", async () => {
  mocks.createSession.mockResolvedValue({
    id: "cs_test_1",
    client_secret: "secret_1",
  });

  const session = await createCheckoutSession({
    orderId: 42,
    amountMinorUnits: 1000000,
    email: "buyer@example.com",
  });

  expect(session.client_secret).toBe("secret_1");
  expect(mocks.createSession).toHaveBeenCalledOnce();

  const [params, options] = mocks.createSession.mock.calls[0];
  expect(params).toMatchObject({
    mode: "payment",
    ui_mode: "elements",
    client_reference_id: "42",
    customer_email: "buyer@example.com",
    line_items: [
      {
        price_data: {
          currency: "huf",
          unit_amount: 1000000,
        },
        quantity: 1,
      },
    ],
  });
  expect(params.return_url).toContain("session_id={CHECKOUT_SESSION_ID}");
  expect(params).not.toHaveProperty("automatic_tax");
  expect(options).toEqual({ idempotencyKey: "order-42" });
});

test("retrieveCheckoutSession delegates to the SDK", async () => {
  mocks.retrieveSession.mockResolvedValue({ id: "cs_test_1" });

  await retrieveCheckoutSession("cs_test_1");

  expect(mocks.retrieveSession).toHaveBeenCalledWith("cs_test_1");
});

test("webhook signature verification uses Stripe's constructEvent", () => {
  mocks.constructEvent.mockImplementation(() => ({ id: "evt_1" }));

  expect(verifyStripeWebhookSignature("{}", "t=1,v1=abc")).toBe(true);
  expect(mocks.constructEvent).toHaveBeenCalledWith(
    "{}",
    "t=1,v1=abc",
    "whsec_test",
  );

  mocks.constructEvent.mockImplementation(() => {
    throw new Error("bad signature");
  });

  expect(verifyStripeWebhookSignature("{}", null)).toBe(false);
});
