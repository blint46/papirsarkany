import type { Order, Prisma } from "prisma/generated/client";
import type { PricedCartItem } from "./catalog-pricing";
import { VAT_RATE } from "./money";
import prisma from "./prisma";
import type { CartItem, OrderForm } from "./validation-schemas";

export type OrderMoneySnapshot = {
  subtotal: number;
  shippingFee: number;
  billingFee: number;
  totalPrice: number;
};

type CreateOrderOptions = {
  money?: OrderMoneySnapshot;
  stripeSessionId?: string;
  foxpostOperatorId?: string;
};

/** Prices an old cart line when no authoritative snapshot is supplied. */
function legacyUnitPrice(item: CartItem): number {
  return item.price;
}

function variantLabel(item: CartItem): string | null {
  if (!item.variant) {
    return null;
  }

  const parts = [
    item.variant.diameter !== undefined
      ? `${item.variant.diameter} mm`
      : undefined,
    item.variant.lengthCm !== undefined
      ? `${item.variant.lengthCm} cm`
      : undefined,
    item.variant.meters !== undefined ? `${item.variant.meters} m` : undefined,
  ].filter((part): part is string => part !== undefined);

  return parts.length > 0 ? parts.join(" / ") : null;
}

export async function createOrder(
  orderForm: OrderForm,
  products: CartItem[],
  options: CreateOrderOptions = {},
): Promise<Order> {
  const items: PricedCartItem[] = products.map((product) => {
    const authoritativePrice =
      "authoritativePrice" in product &&
      typeof product.authoritativePrice === "number"
        ? product.authoritativePrice
        : legacyUnitPrice(product);

    return {
      ...product,
      authoritativePrice,
      lineTotal: authoritativePrice * product.quantity,
    };
  });

  const defaultSubtotal = items.reduce(
    (total, item) => total + item.lineTotal,
    0,
  );
  const money = options.money ?? {
    subtotal: defaultSubtotal,
    shippingFee: 0,
    billingFee: 0,
    totalPrice: defaultSubtotal,
  };

  return await prisma.$transaction(async (tx) => {
    const user = await tx.customer.upsert({
      create: {
        email: orderForm.email,
        firstName: orderForm.firstName,
        lastName: orderForm.lastName,
        phone: orderForm.phoneNumber,

        shippingPostcode: orderForm.shippingPostcode,
        shippingCity: orderForm.shippingCity,
        shippingAddress: orderForm.shippingAddress,
        shippingSubaddress: orderForm.shippingSubaddress,
        billingPostcode: orderForm.billingPostcode,
        billingCity: orderForm.billingCity,
        billingAddress: orderForm.billingAddress,
        billingSubaddress: orderForm.billingSubaddress,
      },
      where: {
        email: orderForm.email,
      },
      update: {
        email: orderForm.email,
        firstName: orderForm.firstName,
        lastName: orderForm.lastName,
        phone: orderForm.phoneNumber,
      },
    });

    const order = await tx.order.create({
      data: {
        customerId: user.id,
        status: "Pending",
        shippingMode: orderForm.shippingOption,
        paymentMode: orderForm.paymentOption,
        comment: orderForm.comment,
        foxpostOperatorId: options.foxpostOperatorId,

        shippingPostcode: orderForm.shippingPostcode,
        shippingCity: orderForm.shippingCity,
        shippingAddress: orderForm.shippingAddress,
        shippingSubaddress: orderForm.shippingSubaddress,
        billingPostcode: orderForm.billingPostcode,
        billingCity: orderForm.billingCity,
        billingAddress: orderForm.billingAddress,
        billingSubaddress: orderForm.billingSubaddress,

        isCompany: orderForm.isCompany ?? false,
        companyName: orderForm.isCompany ? orderForm.companyName : null,
        taxId: orderForm.isCompany ? orderForm.taxId : null,

        currency: "HUF",
        vatRate: VAT_RATE,
        subtotal: money.subtotal,
        shippingFee: money.shippingFee,
        billingFee: money.billingFee,
        totalPrice: money.totalPrice,
        stripeSessionId: options.stripeSessionId,
      },
    });

    const orderItemsToCreate: Prisma.OrderItemUncheckedCreateInput[] =
      items.map((item) => ({
        productId: item._id,
        productName: item.name,
        variant: variantLabel(item),
        orderId: order.id,
        quantity: item.quantity,
        unitPrice: item.authoritativePrice,
        vatRate: VAT_RATE,
        lineTotal: item.lineTotal,
      }));

    await tx.orderItem.createMany({
      data: orderItemsToCreate,
    });

    return order;
  });
}
