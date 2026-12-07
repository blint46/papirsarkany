"use client";

import { useSearchParams } from "next/navigation";
import { type FC, useEffect, useRef, useState } from "react";
import { useCartStore } from "~/store/use-cart-store";
import { useCheckoutFormStore } from "~/store/use-checkout-form-store";
import Heading from "./heading";

type OrderStatusResponse = {
  status?: string;
  invoiceNumber?: string | null;
  error?: string;
};

const SuccessfulOrder: FC = () => {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const resetCart = useCartStore((state) => state.resetCart);
  const resetForm = useCheckoutFormStore((state) => state.resetForm);
  const hasCleared = useRef(false);
  const [status, setStatus] = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState<string | null>(null);

  useEffect(() => {
    if (hasCleared.current) {
      return;
    }
    hasCleared.current = true;
    resetCart();
    resetForm();
  }, [resetCart, resetForm]);

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    let isMounted = true;

    void fetch(
      `/api/checkout/status?session_id=${encodeURIComponent(sessionId)}`,
    )
      .then((response) => response.json() as Promise<OrderStatusResponse>)
      .then((result) => {
        if (!isMounted) {
          return;
        }
        setStatus(result.status ?? null);
        setInvoiceNumber(result.invoiceNumber ?? null);
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, [sessionId]);

  let message = "Hamarosan felveszem önnel a kapcsolatot.";

  if (status === "Pending") {
    message = "A fizetés feldolgozása folyamatban van.";
  } else if (status === "InvoiceFailed") {
    message = "A fizetés sikeres, a számla előkészítése folyamatban van.";
  } else if (["Paid", "Invoiced", "Fullfilled"].includes(status ?? "")) {
    message = "Hamarosan felveszem önnel a kapcsolatot.";
  } else if (status === "Canceled") {
    message = "A rendelés törölve lett.";
  }

  return (
    <div className="grid items-center text-center">
      <div>
        <Heading as="h1" className="font-bold">
          Sikeres rendelés!
        </Heading>
        <div className="">{message}</div>
        {invoiceNumber && <div className="mt-2">Számla: {invoiceNumber}</div>}
      </div>
    </div>
  );
};

export default SuccessfulOrder;
