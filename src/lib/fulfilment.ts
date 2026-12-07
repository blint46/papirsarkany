import type { Prisma } from "prisma/generated/client";
import { getProductById, getProductsByIds } from "./cms";
import { CONTENT_TYPE_PATH_DIRECTORY_MAP } from "./constants";
import { sendEmail, sendOrderEmails } from "./email";
import { env } from "./env";
import { currencyFormatter } from "./formatters";
import {
  createParcel,
  getFoxpostPackageSize,
  getTotalPackageInfo,
} from "./foxpost";
import { isProdEnv, isStageEnv } from "./helpers";
import prisma from "./prisma";
import {
  getMaxInvoiceAttempts,
  type InvoiceLine,
  issueInvoice,
} from "./szamlazz";
import type { OrderMail } from "./types";

type PaidOrder = Prisma.OrderGetPayload<{
  include: { Customers: true; OrderItems: true };
}>;

function invoiceLines(order: PaidOrder): InvoiceLine[] {
  const lines: InvoiceLine[] = order.OrderItems.map((item) => ({
    name: [item.productName, item.variant].filter(Boolean).join(" — "),
    quantity: item.quantity,
    grossTotal: item.lineTotal,
  }));

  if (order.shippingFee && order.shippingFee > 0) {
    lines.push({
      name: "Szállítási költség",
      quantity: 1,
      grossTotal: order.shippingFee,
    });
  }

  if (order.billingFee && order.billingFee > 0) {
    lines.push({
      name: "Számlázási költség",
      quantity: 1,
      grossTotal: order.billingFee,
    });
  }

  return lines;
}

async function issueInvoiceWithRetries(order: PaidOrder) {
  let lastError = "Ismeretlen számlázási hiba";

  for (let attempt = 1; attempt <= getMaxInvoiceAttempts(); attempt += 1) {
    await prisma.order.update({
      where: { id: order.id },
      data: { invoiceAttempts: attempt },
    });

    const result = await issueInvoice({
      orderId: order.id,
      isCompany: order.isCompany,
      companyName: order.companyName,
      taxId: order.taxId,
      customerName:
        `${order.Customers.lastName} ${order.Customers.firstName}`.trim(),
      customerEmail: order.Customers.email,
      customerPostcode: order.billingPostcode ?? order.shippingPostcode,
      customerCity: order.billingCity ?? order.shippingCity,
      customerAddress: order.billingAddress ?? order.shippingAddress,
      paymentMode: order.paymentMode,
      lines: invoiceLines(order),
    });

    if (result.success) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          invoiceNumber: result.invoiceNumber,
          invoiceError: null,
          status: "Invoiced",
        },
      });
      return;
    }

    lastError = result.errorCode
      ? `${result.errorCode}: ${result.message}`
      : result.message;
  }

  // Invoicing must never block fulfilment of an already paid order.
  await prisma.order.update({
    where: { id: order.id },
    data: { status: "InvoiceFailed", invoiceError: lastError },
  });
}

async function sendPaidOrderEmails(order: PaidOrder) {
  if (!(isProdEnv() || isStageEnv())) {
    return;
  }

  const orderEmailData: OrderMail = {
    orderId: order.id,
    contact: {
      email: order.Customers.email,
      firstName: order.Customers.firstName,
      lastName: order.Customers.lastName,
      phone: order.Customers.phone,
    },
    shippingOption: order.shippingMode as OrderMail["shippingOption"],
    shipping: {
      postcode: order.shippingPostcode ?? "",
      city: order.shippingCity ?? "",
      address: order.shippingAddress ?? "",
      subaddress: order.shippingSubaddress ?? "",
    },
    paymentOption: order.paymentMode as OrderMail["paymentOption"],
    billing: {
      postcode: order.billingPostcode ?? "",
      city: order.billingCity ?? "",
      address: order.billingAddress ?? "",
      subaddress: order.billingSubaddress ?? "",
    },
    comment: order.comment ?? undefined,
    products: await Promise.all(
      order.OrderItems.map(async (item) => {
        const product = await getProductById(item.productId);
        const productURL = product
          ? new URL(
              `${CONTENT_TYPE_PATH_DIRECTORY_MAP[product._type]}/${product.slug?.current ?? ""}`,
              env.SITE_URL,
            )
          : null;

        return {
          name: item.productName,
          price: currencyFormatter(item.unitPrice),
          quantity: item.quantity.toString(),
          imageUrl: null,
          url: productURL?.href ?? null,
        };
      }),
    ),
    shippingFee:
      order.shippingFee !== null ? currencyFormatter(order.shippingFee) : null,
    billingFee:
      order.billingFee !== null && order.billingFee > 0
        ? currencyFormatter(order.billingFee)
        : null,
    total: currencyFormatter(order.totalPrice ?? 0),
  };

  await sendOrderEmails(orderEmailData);
}

async function createFoxpostParcel(order: PaidOrder) {
  if (order.shippingMode !== "Foxpost" || !order.foxpostOperatorId) {
    return;
  }

  const products = await getProductsByIds(
    order.OrderItems.map((item) => item.productId),
  );
  const packageInfo = getTotalPackageInfo(
    order.OrderItems.flatMap((item) => {
      const product = products.find(
        (candidate) => candidate._id === item.productId,
      );
      return product?.packageInfo
        ? [{ packageInfo: product.packageInfo, quantity: item.quantity }]
        : [];
    }),
  );

  const response = await createParcel({
    cod: 0, // paid online, no cash on delivery
    destination: order.foxpostOperatorId,
    recipientEmail: order.Customers.email,
    recipientName: `${order.Customers.lastName} ${order.Customers.firstName}`,
    recipientPhone: order.Customers.phone,
    size: getFoxpostPackageSize(packageInfo) || "M",
  });

  const responseBody = (await response.json()) as {
    valid: boolean;
    parcels: unknown[];
  };

  if (!response.ok || !responseBody.valid) {
    throw new Error(`Foxpost parcel failed: ${response.statusText}`);
  }
}

/**
 * Webhook-side fulfilment. The atomic updateMany is the single idempotency
 * guard: repeated Stripe events cannot double-issue invoices or parcels.
 */
export async function fulfilPaidOrder(orderId: number): Promise<void> {
  const claim = await prisma.order.updateMany({
    where: {
      id: orderId,
      stripeSessionId: { not: null },
      fulfilledAt: null,
      status: { in: ["Pending", "Paid", "InvoiceFailed", "Invoiced"] },
    },
    data: { status: "Paid" },
  });

  if (claim.count === 0) {
    return;
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { Customers: true, OrderItems: true },
  });

  if (!order) {
    return;
  }

  if (order.invoiceNumber) {
    // A previous attempt may have invoiced before failing on emails or parcel.
    await prisma.order.update({
      where: { id: orderId },
      data: { status: "Invoiced" },
    });
  }

  try {
    if (!order.invoiceNumber) {
      await issueInvoiceWithRetries(order);
    }

    await sendPaidOrderEmails(order);
    await createFoxpostParcel(order);

    await prisma.order.update({
      where: { id: orderId },
      data: { fulfilledAt: new Date() },
    });
  } catch (error) {
    console.error("Fulfilment error", error);

    if (isProdEnv()) {
      await sendEmail({
        from: env.SENDER_EMAIL,
        to: "balint.ducsai@gmail.com",
        subject: `error detected in papirsarkany.hu fulfilment #${orderId}`,
        text: `Error caught while fulfilling order ${orderId}. \nreason: ${error}`,
      });
    }

    // Leave fulfilledAt null so a later retry can finish the side effects.
    await prisma.order.update({
      where: { id: orderId },
      data: { invoiceError: String(error) },
    });
  }
}
