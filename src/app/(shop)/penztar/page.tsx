import type { Metadata } from "next";
import type { FC } from "react";
import CheckoutBillingForm from "~/components/checkout-billing-form";
import CheckoutFormStepper from "~/components/checkout-form-stepper";
import CheckoutPaymentForm from "~/components/checkout-payment-form";
import CheckoutShippingForm from "~/components/checkout-shipping-form";
import CheckoutSummaryForm from "~/components/checkout-summary-form";
import { getContact } from "~/lib/cms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pénztár",
  description: "Pénztár.",
};

const Checkout: FC = async () => {
  const contact = await getContact();

  if (!contact) {
    return null;
  }

  return (
    <CheckoutFormStepper>
      <CheckoutShippingForm contact={contact} />
      <CheckoutBillingForm />
      <CheckoutSummaryForm />
      <CheckoutPaymentForm />
    </CheckoutFormStepper>
  );
};

export default Checkout;
