"use client";

import {
  loadStripe,
  type StripeCheckoutLoadActionsSuccess,
} from "@stripe/stripe-js";
import { type FC, useEffect, useId, useRef, useState } from "react";
import { useCheckoutFormStore } from "~/store/use-checkout-form-store";
import Heading from "./heading";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

let stripePromise: ReturnType<typeof loadStripe> | undefined;

function getStripe() {
  stripePromise ??= loadStripe(publishableKey);
  return stripePromise;
}

const CheckoutPaymentForm: FC = () => {
  const clientSecret = useCheckoutFormStore(
    (state) => state.stripeClientSecret,
  );
  const [actions, setActions] =
    useState<StripeCheckoutLoadActionsSuccess | null>(null);
  const [canConfirm, setCanConfirm] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const paymentElementId = useId();

  useEffect(() => {
    if (!clientSecret || !containerRef.current) {
      return;
    }

    let isMounted = true;

    void getStripe().then((stripe) => {
      if (!isMounted || !stripe || !containerRef.current) {
        return;
      }

      if (!stripe.initCheckoutElementsSdk) {
        setError("Stripe.js nem támogatja a Checkout Elements megjelenítését.");
        return;
      }

      const checkout = stripe.initCheckoutElementsSdk({
        clientSecret,
        elementsOptions: { appearance: { theme: "stripe" } },
      });
      checkout.createPaymentElement().mount(containerRef.current);
      checkout.on("change", (session) => {
        setCanConfirm(session.canConfirm ?? false);
      });

      void checkout.loadActions().then((result) => {
        if (!isMounted) {
          return;
        }

        if (result.type === "success") {
          setActions(result.actions);
        } else {
          setError(
            result.error.message ?? "Nem sikerült betölteni a fizetést.",
          );
        }
      });
    });

    return () => {
      isMounted = false;
    };
  }, [clientSecret]);

  const onPayClick = async () => {
    if (!actions) {
      return;
    }

    setError(null);
    const result = await actions.confirm();

    if (result.type === "error") {
      setError(result.error?.message ?? "A fizetés nem sikerült.");
    }
  };

  return (
    <div className="mx-auto max-w-(--breakpoint-md) space-y-6">
      <Heading as="h1" className="text-center font-bold">
        Online fizetés
      </Heading>

      {!clientSecret ? (
        <p>Fizetési adatok előkészítése…</p>
      ) : (
        <>
          <div ref={containerRef} id={paymentElementId} />

          {error && <p className="text-error">{error}</p>}

          <button
            type="button"
            className="d-btn d-btn-primary w-full"
            onClick={() => void onPayClick()}
            disabled={!actions || !canConfirm}
          >
            Fizetés
          </button>
        </>
      )}
    </div>
  );
};

export default CheckoutPaymentForm;
