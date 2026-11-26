import { FormProvider, useForm } from "react-hook-form";
import { expect, test } from "vitest";
import { render, renderHook } from "vitest-browser-react";

import FormattedPhoneNumberInput from "~/components/formatted-phone-number-input";

test("should render phone number input value in a formatted way", async () => {
  const { result } = await renderHook(() => useForm());

  const { register } = result.current;

  const screen = await render(
    <FormProvider {...result.current}>
      <FormattedPhoneNumberInput {...register("phoneNumber")} />
    </FormProvider>,
  );

  const input = screen.getByRole("textbox");

  await expect.element(input).toHaveAttribute("placeholder", "+36 20 123 4567");

  await input.click();
  await input.fill("+36707654321");
  await input.element().blur();

  await expect.element(input).toHaveValue("+36 70 765 4321");
});
