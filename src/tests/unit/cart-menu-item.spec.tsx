import { expect, test } from "vitest";
import { render, renderHook } from "vitest-browser-react";

import CartMenuItem from "~/components/cart-menu-item";
import useCart from "~/hooks/use-cart";
import { kiteMock } from "~/mocks/product.mock";
import { useCartStore } from "~/store/use-cart-store";

test("should render with correct numberof of total cart items", async () => {
  await renderHook(() =>
    useCartStore.setState({
      cart: [
        {
          ...kiteMock,
          quantity: 2,
        },
      ],
    }),
  );

  await renderHook(() => useCart());

  const screen = await render(<CartMenuItem />);

  await expect
    .element(screen.getByTestId("cart-menu-item-total-count"))
    .toHaveTextContent("2");
});

test("should rendered as a link to the cart page", async () => {
  await renderHook(() =>
    useCartStore.setState({
      cart: [
        {
          ...kiteMock,
          quantity: 2,
        },
      ],
    }),
  );

  const screen = await render(<CartMenuItem />);

  await expect
    .element(screen.getByRole("link"))
    .toHaveAttribute("href", "/kosar");
});
