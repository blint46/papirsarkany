import "client-only";

import useCart from "~/hooks/use-cart";
import { useCartStore } from "~/store/use-cart-store";
import { useFoxpostParcelBoxStore } from "~/store/use-foxpost-parcel-box-store";
import type { OrderRequestBody } from "../lib/types";
import type { CheckoutRequestBody, OrderForm } from "../lib/validation-schemas";

export function useOrder() {
  const { getTotalPrice } = useCart();

  const foxpostOperatorId = useFoxpostParcelBoxStore(
    (state) => state.destination,
  );

  const cart = useCartStore((state) => state.cart);
  const shippingFee = useCartStore((state) => state.shippingFee);
  const billingFee = useCartStore((state) => state.billingFee);

  const sendOrder = (formData: OrderForm) => {
    const totalPrice = getTotalPrice();

    return fetch("/api/order", {
      method: "POST",
      body: JSON.stringify({
        formData,
        cart,
        totalPrice,
        foxpostOperatorId,
        shippingFee: shippingFee,
        billingFee: billingFee,
      } satisfies OrderRequestBody),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });
  };

  const createCheckout = async (formData: OrderForm) => {
    const body = {
      formData,
      cart,
      foxpostOperatorId,
      shippingFee: typeof shippingFee === "number" ? shippingFee : 0,
      billingFee,
    } satisfies CheckoutRequestBody;

    const response = await fetch("/api/checkout", {
      method: "POST",
      body: JSON.stringify(body),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });

    const result = (await response.json()) as {
      clientSecret?: string;
      orderId?: number;
      error?: string;
    };

    if (!response.ok || !result.clientSecret) {
      throw new Error(result.error ?? response.statusText);
    }

    return result;
  };

  return {
    sendOrder,
    createCheckout,
  };
}
