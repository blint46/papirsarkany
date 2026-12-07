"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { redirect, useRouter } from "next/navigation";
import { Children, type FC, type ReactNode, useEffect } from "react";
import {
  FormProvider,
  type SubmitErrorHandler,
  type SubmitHandler,
  useForm,
} from "react-hook-form";

import { useOrder } from "~/hooks/use-order";
import { type OrderForm, orderFormSchema } from "~/lib/validation-schemas";
import { useCartStore } from "~/store/use-cart-store";
import { useCheckoutFormStore } from "~/store/use-checkout-form-store";
import StepProgress from "./step-progress";

type CheckoutStepperProps = {
  children: ReactNode;
};

const CheckoutFormStepper: FC<CheckoutStepperProps> = ({ children }) => {
  const router = useRouter();

  const hasHydrated = useCartStore((state) => state._hasHydrated);
  const cart = useCartStore((state) => state.cart);
  const resetCart = useCartStore((state) => state.resetCart);

  const step = useCheckoutFormStore((state) => state.step);
  const nextStep = useCheckoutFormStore((state) => state.nextStep);
  const formValues = useCheckoutFormStore((state) => state.formValues);
  const setFormValues = useCheckoutFormStore((state) => state.setFormValues);
  const setStep = useCheckoutFormStore((state) => state.setStep);
  const setStripeClientSecret = useCheckoutFormStore(
    (state) => state.setStripeClientSecret,
  );
  const resetForm = useCheckoutFormStore((state) => state.resetForm);

  const { sendOrder, createCheckout } = useOrder();

  const allSteps = Children.toArray(children);
  const availableSteps = allSteps.filter(
    (_child, index) => index !== 3 || formValues.paymentOption === "OnlineCard",
  );
  const isLast = step === availableSteps.length - 1;

  useEffect(() => {
    if (step >= availableSteps.length) {
      setStep(availableSteps.length - 1);
    }
  }, [availableSteps.length, setStep, step]);

  const formMethods = useForm<OrderForm>({
    resolver: zodResolver(orderFormSchema[step]),
    defaultValues: {
      ...formValues,
    },
  });

  const {
    formState: { isSubmitting },
    handleSubmit,
    reset,
  } = formMethods;

  const shippingFee = useCartStore((state) => state.shippingFee);
  const billingFee = useCartStore((state) => state.billingFee);

  const onSubmit: SubmitHandler<OrderForm> = async (data) => {
    if (isSubmitting) {
      return;
    }

    setFormValues(data);

    const fullFormData = { ...formValues, ...data, shippingFee, billingFee };

    if (!isLast) {
      if (step === 2 && fullFormData.paymentOption === "OnlineCard") {
        try {
          const { clientSecret } = await createCheckout(fullFormData);
          setStripeClientSecret(clientSecret ?? null);
          nextStep();
          window.scrollTo(0, 0);
        } catch (error) {
          alert(
            `${error}\nHiba történt a fizetés előkészítésekor. \nVegye fel a kapcsolatot a mail@papapirsarkany.hu e-mail címen!`,
          );
        }
        return;
      }

      nextStep();
      window.scrollTo(0, 0);
      return;
    }

    try {
      const res = await sendOrder(fullFormData);

      if (!res.ok) {
        throw new Error(res.statusText);
      }

      await resetFormStores();

      router.push("/sikeres-rendeles");
    } catch (error) {
      alert(
        `${error}\nHiba történt a rendelés leadásakor. \nVegye fel a kapcsolatot a mail@papapirsarkany.hu e-mail címen!`,
      );
    }
  };

  const onInvalid: SubmitErrorHandler<OrderForm> = (errors) => {
    for (const key in errors) {
      if (Object.hasOwn(errors, key)) {
        const element = errors[key as keyof typeof errors];

        if (!element) {
          return;
        }

        // scroll to errors with non <input /> fields (e.g.: FoxpostMap)
        if (element.ref instanceof HTMLElement) {
          if (element.ref.tagName !== "INPUT") {
            element.ref.scrollIntoView?.({
              behavior: "instant",
              block: "center",
            });
          }
        }
      }
    }
  };

  const resetFormStores = (): Promise<void> => {
    return new Promise((resolve) => {
      resetCart();
      resetForm();
      reset();
      resolve();
    });
  };

  if (!hasHydrated) {
    return;
  }

  if (cart.length < 1) {
    redirect("/kosar");
  }

  return (
    <div
      className={`container py-8 ${!isLast ? "max-w-(--breakpoint-xl)" : ""}`}
    >
      <FormProvider {...formMethods}>
        <form
          onSubmit={handleSubmit(
            async (data) => await onSubmit(data),
            onInvalid,
          )}
          className="space-y-4 [&>h2]:py-2"
        >
          <div className="mx-auto max-w-(--breakpoint-md)">
            <StepProgress />
          </div>
          {availableSteps[step]}
        </form>
      </FormProvider>
    </div>
  );
};

export default CheckoutFormStepper;
