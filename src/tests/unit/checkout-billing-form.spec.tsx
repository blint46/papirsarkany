import { FormProvider, useForm } from "react-hook-form";
import { expect, test, vi } from "vitest";
import { render, renderHook } from "vitest-browser-react";
import CheckoutBillingForm from "~/components/checkout-billing-form";
import type { OrderForm } from "~/lib/validation-schemas";

test("should throw error if shipping option was not selected", async () => {
  const consoleErrorMock = vi
    .spyOn(console, "error")
    // biome-ignore lint/suspicious/noEmptyBlockStatements: overrides console error to suppress expected errors during the test
    .mockImplementation(() => {});

  const {
    result: { current: methods },
  } = await renderHook(() => useForm<OrderForm>());

  await expect(
    render(
      <FormProvider {...methods}>
        <CheckoutBillingForm />
      </FormProvider>,
    ),
  ).rejects.toThrowError("Érvénytelen szállitási mód");

  consoleErrorMock.mockRestore();
});

test('should render isSameAdressAsShipping checkbox connected to the form if "Postai szállítás" was selected ', async () => {
  const {
    result: { current: methods },
  } = await renderHook(() =>
    useForm<OrderForm>({
      defaultValues: {
        shippingOption: "Post",
        isSameAdressAsShipping: true,
      },
    }),
  );

  const screen = await render(
    <FormProvider {...methods}>
      <CheckoutBillingForm />
    </FormProvider>,
  );

  const isSameAdressAsShippingCheckbox = screen.getByLabelText(
    "A számlázási adataim megegyeznek a szállítási címemmel",
  );

  await expect.element(isSameAdressAsShippingCheckbox).toBeInTheDocument();

  expect(methods.getValues("isSameAdressAsShipping")).toBe(true);

  await isSameAdressAsShippingCheckbox.click();

  await expect
    .poll(() => methods.getValues("isSameAdressAsShipping"))
    .toBe(false);
});

test("should  rendered billing information inputs", async () => {
  const {
    result: { current: methods },
  } = await renderHook(() =>
    useForm<OrderForm>({
      defaultValues: {
        shippingOption: "PersonalPickup",
      },
    }),
  );

  const screen = await render(
    <FormProvider {...methods}>
      <CheckoutBillingForm />
    </FormProvider>,
  );

  expect(screen.getByRole("textbox").all()).toHaveLength(4);
});
