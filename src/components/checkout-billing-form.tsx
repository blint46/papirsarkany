"use client";

import { type ChangeEvent, type FC, useId } from "react";
import { useFormContext } from "react-hook-form";
import type { PaymentMode, ShippingMode } from "~/lib/order-values";
import type { BillingFee, BillingOptionValue } from "~/lib/types";
import type { OrderForm } from "~/lib/validation-schemas";
import { useCheckoutFormStore } from "~/store/use-checkout-form-store";
import BillingOptionRadioInput from "./billing-option-radio-input";
import Heading from "./heading";

const CheckoutBillingForm: FC = () => {
  const {
    register,
    formState: { errors },
    getValues,
    watch,
    setValue,
    trigger,
  } = useFormContext<OrderForm>();
  const fieldId = useId();

  const prevStep = useCheckoutFormStore((state) => state.prevStep);

  const shippingBillingMap: Record<
    ShippingMode,
    {
      billingOptionValue: BillingOptionValue;
      paymentMode: PaymentMode;
      billingFee?: BillingFee;
    }[]
  > = {
    PersonalPickup: [
      {
        paymentMode: "Transfer",
        billingOptionValue: "Előreutalással",
        billingFee: undefined,
      },
      {
        paymentMode: "OnlineCard",
        billingOptionValue: "Online bankkártya (Stripe)",
        billingFee: undefined,
      },
      {
        paymentMode: "Cash",
        billingOptionValue: "Átvételkor készpénzel",
        billingFee: undefined,
      },
    ],
    Foxpost: [
      {
        paymentMode: "Transfer",
        billingOptionValue: "Előreutalással",
        billingFee: undefined,
      },
      {
        paymentMode: "OnlineCard",
        billingOptionValue: "Online bankkártya (Stripe)",
        billingFee: undefined,
      },
      {
        paymentMode: "Card",
        billingOptionValue: "Átvételkor bankártyával",
        billingFee: undefined,
      },
    ],
    Post: [
      {
        paymentMode: "Transfer",
        billingOptionValue: "Előreutalással",
        billingFee: undefined,
      },
      {
        paymentMode: "OnlineCard",
        billingOptionValue: "Online bankkártya (Stripe)",
        billingFee: undefined,
      },
      {
        paymentMode: "Cash",
        billingOptionValue: "Átvételkor készpénzel",
        billingFee: undefined,
      },
    ],
  };

  const selectedShippingOption = getValues("shippingOption");

  if (!selectedShippingOption) {
    throw new Error("Érvénytelen szállitási mód");
  }

  const onIsSameAdressAsShippingChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      syncShippingAndBilling();
      setValue("isSameAdressAsShipping", true);
    } else {
      setValue("billingPostcode", "");
      setValue("billingCity", "");
      setValue("billingAddress", "");
      setValue("billingSubaddress", "");
      setValue("isSameAdressAsShipping", false);
    }

    trigger(["isSameAdressAsShipping"]);
  };

  const syncShippingAndBilling = () => {
    if (
      selectedShippingOption === "Post" &&
      getValues("isSameAdressAsShipping")
    ) {
      setValue("billingPostcode", getValues("shippingPostcode") || "");
      setValue("billingCity", getValues("shippingCity") || "");
      setValue("billingAddress", getValues("shippingAddress") || "");
      setValue("billingSubaddress", getValues("shippingSubaddress"));
    }
  };
  return (
    <div className="mx-auto max-w-(--breakpoint-sm) space-y-2">
      <Heading as={"h2"} className="underline underline-offset-8">
        Fizetés
      </Heading>

      {shippingBillingMap[selectedShippingOption].map(
        ({ paymentMode, billingOptionValue, billingFee }) => (
          <BillingOptionRadioInput
            key={paymentMode}
            value={paymentMode}
            label={billingOptionValue}
            billingFee={billingFee}
            isDisabled={billingFee === null}
          />
        ),
      )}

      <span className="text-error">{errors.paymentOption?.message}</span>

      <Heading as={"h2"} className="underline underline-offset-8">
        Számlázási cím
      </Heading>

      {selectedShippingOption === "Post" && (
        <fieldset className="d-fieldset pt-4">
          <label className="d-label cuisor-pointer justify-start gap-x-2">
            <input
              {...register("isSameAdressAsShipping")}
              onChange={(e) => onIsSameAdressAsShippingChange(e)}
              type="checkbox"
              className="d-checkbox checked:d-checkbox-primary"
            />
            <span className="d-label-text">
              A számlázási adataim megegyeznek a szállítási címemmel
            </span>
          </label>
        </fieldset>
      )}

      {(selectedShippingOption !== "Post" ||
        !getValues("isSameAdressAsShipping")) && (
        <>
          <fieldset className="d-fieldset">
            <label className="d-label" htmlFor={`${fieldId}-billingPostcode`}>
              <span className="d-label-text text-lg">Irányítószám</span>
            </label>
            <input
              id={`${fieldId}-billingPostcode`}
              type="text"
              className="d-input w-full"
              {...register("billingPostcode")}
            />
            <label className="d-label" htmlFor={`${fieldId}-billingPostcode`}>
              <span className="d-label-text-alt text-error">
                {errors.billingPostcode?.message}
              </span>
            </label>
          </fieldset>
          <fieldset className="d-fieldset">
            <label className="d-label" htmlFor={`${fieldId}-billingCity`}>
              <span className="d-label-text text-lg">Város</span>
            </label>
            <input
              id={`${fieldId}-billingCity`}
              type="text"
              className="d-input w-full"
              {...register("billingCity")}
            />
            <label className="d-label" htmlFor={`${fieldId}-billingCity`}>
              <span className="d-label-text-alt text-error">
                {errors.billingCity?.message}
              </span>
            </label>
          </fieldset>
          <fieldset className="d-fieldset">
            <label className="d-label" htmlFor={`${fieldId}-billingAddress`}>
              <span className="d-label-text text-lg">Cím</span>
            </label>
            <input
              id={`${fieldId}-billingAddress`}
              type="text"
              placeholder="Utca, házszám"
              className="d-input w-full"
              {...register("billingAddress")}
            />
            <label className="d-label" htmlFor={`${fieldId}-billingAddress`}>
              <span className="d-label-text-alt text-error">
                {errors.billingAddress?.message}
              </span>
            </label>
            <input
              type="text"
              placeholder="Emelet, ajtó, egyéb (opcionális)"
              className="d-input w-full"
              {...register("billingSubaddress")}
            />
            <div className="d-label">
              <span className="d-label-text-alt text-error">
                {errors.billingSubaddress?.message}
              </span>
            </div>
          </fieldset>
        </>
      )}

      <fieldset className="d-fieldset pt-4">
        <label className="d-label cursor-pointer justify-start gap-x-2">
          <input
            {...register("isCompany")}
            type="checkbox"
            className="d-checkbox checked:d-checkbox-primary"
          />
          <span className="d-label-text">Céges vásárlás</span>
        </label>
      </fieldset>

      {watch("isCompany") && (
        <fieldset className="d-fieldset space-y-2">
          <label className="d-label" htmlFor={`${fieldId}-companyName`}>
            <span className="d-label-text text-lg">Cég neve</span>
          </label>
          <input
            id={`${fieldId}-companyName`}
            type="text"
            className="d-input w-full"
            {...register("companyName")}
          />
          <div className="d-label">
            <span className="d-label-text-alt text-error">
              {errors.companyName?.message}
            </span>
          </div>
          <label className="d-label" htmlFor={`${fieldId}-taxId`}>
            <span className="d-label-text text-lg">Adószám</span>
          </label>
          <input
            id={`${fieldId}-taxId`}
            type="text"
            placeholder="12345678-1-23"
            className="d-input w-full"
            {...register("taxId")}
          />
          <div className="d-label">
            <span className="d-label-text-alt text-error">
              {errors.taxId?.message}
            </span>
          </div>
        </fieldset>
      )}

      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:justify-between">
        <button
          type="button"
          className="d-btn d-btn-outline d-btn-neutral d-btn-block uppercase sm:w-auto"
          onClick={prevStep}
        >
          Vissza
        </button>
        <button
          type="submit"
          className="d-btn d-btn-primary d-btn-block uppercase sm:w-auto"
          onClick={() => syncShippingAndBilling()}
        >
          Tovább
        </button>
      </div>
    </div>
  );
};

export default CheckoutBillingForm;
