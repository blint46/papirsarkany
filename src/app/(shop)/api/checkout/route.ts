import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { CartValidationError, priceCart } from "~/lib/catalog-pricing";
import { getProductsByIds } from "~/lib/cms";
import { createOrder } from "~/lib/db";
import { formatZodErrors } from "~/lib/formatters";
import { normalizeOrderForm } from "~/lib/helpers";
import { toStripeMinorUnits } from "~/lib/money";
import prisma from "~/lib/prisma";
import { createCheckoutSession } from "~/lib/stripe";
import { checkoutRequestSchema } from "~/lib/validation-schemas";

export async function POST(request: Request) {
  let orderId: number | undefined;

  try {
    const body = checkoutRequestSchema.parse(await request.json());

    if (body.formData.paymentOption !== "OnlineCard") {
      return NextResponse.json(
        { error: "Ez a végpont csak online kártyás fizetéshez használható." },
        { status: 400 },
      );
    }

    const catalog = await getProductsByIds([
      ...new Set(body.cart.map((item) => item._id)),
    ]);
    const pricedItems = priceCart(body.cart, catalog);

    const subtotal = pricedItems.reduce(
      (total, item) => total + item.lineTotal,
      0,
    );
    // TODO: postage is currently 0 Ft; keep the client-provided fee until the
    // final shipping price is agreed with the seller.
    const totalPrice = subtotal + body.shippingFee + body.billingFee;

    const order = await createOrder(
      normalizeOrderForm(body.formData),
      pricedItems,
      {
        money: {
          subtotal,
          shippingFee: body.shippingFee,
          billingFee: body.billingFee,
          totalPrice,
        },
        foxpostOperatorId: body.foxpostOperatorId,
      },
    );
    orderId = order.id;

    const session = await createCheckoutSession({
      orderId: order.id,
      amountMinorUnits: toStripeMinorUnits(totalPrice),
      email: body.formData.email,
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
    });

    return NextResponse.json({
      orderId: order.id,
      clientSecret: session.client_secret,
    });
  } catch (error) {
    console.error(error);

    if (orderId !== undefined) {
      await prisma.order
        .update({
          where: { id: orderId },
          data: { status: "Canceled" },
        })
        .catch(console.error);
    }

    if (error instanceof CartValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: `Validation error: ${formatZodErrors(error)}` },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
