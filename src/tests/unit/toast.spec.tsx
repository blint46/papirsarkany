import { expect, test } from "vitest";
import { render, renderHook } from "vitest-browser-react";

import Toast from "~/components/toast";
import ToastContainer from "~/components/toast-container";
import type { Toast as ToastProps } from "~/lib/types";
import { useToastStore } from "~/store/use-toast-store";

test("Error Toast should match snapshot", async () => {
  const errorToast: ToastProps = {
    id: "error-toast-test",
    type: "error",
    message: "Something terribly went wrong!",
  };

  const { container } = await render(<Toast toast={errorToast} />);

  expect(container).toMatchSnapshot();
});

test("Success Toast should match snapshot", async () => {
  const successToast: ToastProps = {
    id: "success-toast-test",
    type: "success",
    message: "Congrats! You are awesome!",
  };

  const { container } = await render(<Toast toast={successToast} />);

  expect(container).toMatchSnapshot();
});

test("Toast container should render toasts programmatically", async () => {
  const toast: ToastProps = {
    id: "success-toast-test",
    type: "error",
    message: "Hurray! You are awesome!",
  };

  const screen = await render(<ToastContainer />);

  const { result } = await renderHook(() =>
    useToastStore((state) => state.toast),
  );

  result.current(toast);

  await expect.element(screen.getByText(toast.message)).toBeInTheDocument();
  await expect
    .element(screen.getByText(toast.message))
    .toHaveTextContent("Hurray! You are awesome!");
});
