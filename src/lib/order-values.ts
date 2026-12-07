/**
 * Application-owned values for the order lookup tables in Prisma.
 * The database stores these strings; the tables only guarantee referential integrity.
 */
export const ORDER_STATUSES = [
  "Pending",
  "Paid",
  "InvoiceFailed",
  "Invoiced",
  "Canceled",
  "Fullfilled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SHIPPING_MODES = ["PersonalPickup", "Post", "Foxpost"] as const;
export type ShippingMode = (typeof SHIPPING_MODES)[number];

export const PAYMENT_MODES = [
  "Cash",
  "Card",
  "Transfer",
  "OnlineCard",
] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];
