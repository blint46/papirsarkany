import { expect, test } from "vitest";
import { render, renderHook } from "vitest-browser-react";

import AddToCartButton from "~/components/add-to-cart-button";
import useCart from "~/hooks/use-cart";
import { useCartStore } from "~/store/use-cart-store";
import { kiteMock } from "../../mocks/product.mock";

test('Add to cart button has text "Kosárba"', async () => {
  const screen = await render(<AddToCartButton product={kiteMock} />);

  await expect.element(screen.getByRole("button")).toHaveTextContent("Kosárba");
});

test("Add to cart button increases item quantity in cart on click", async () => {
  const screen = await render(<AddToCartButton product={kiteMock} />);

  await renderHook(() => useCartStore.setState({ cart: [] }));

  const button = screen.getByRole("button");

  await button.click();
  await button.click();

  const { result: useCartStoreResult } = await renderHook(() =>
    useCartStore.getState(),
  );
  const { result: useCartHookResult } = await renderHook(() => useCart());

  const { cart } = useCartStoreResult.current;

  expect(cart).toHaveLength(1);

  expect(useCartHookResult.current.getTotalItemCount()).toBe(2);
});
