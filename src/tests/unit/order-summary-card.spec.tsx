import { expect, test } from "vitest";
import { render, renderHook } from "vitest-browser-react";
import OrderSummaryCard from "~/components/order-summary-card";
import { kiteMock } from "~/mocks/product.mock";
import { useCartStore } from "~/store/use-cart-store";

test('should render "Üres a kosarad" when cart is empty', async () => {
  await renderHook(() => useCartStore.setState({ cart: [] }));

  const { container, getByText } = await render(<OrderSummaryCard />);

  await expect.element(getByText("Üres a kosarad.")).toBeInTheDocument();
  expect(container).toMatchSnapshot();
});

test('should render "definitive" layout when provided', async () => {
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

  const { container, getByTestId } = await render(
    <OrderSummaryCard layout="definitive" />,
  );
  await expect
    .element(getByTestId("cart-item-controls"))
    .not.toBeInTheDocument();
  expect(container).toMatchSnapshot();
});

test('should render "full" layout by default', async () => {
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

  const { container, getByTestId } = await render(<OrderSummaryCard />);
  await expect.element(getByTestId("cart-item-controls")).toBeInTheDocument();
  expect(container).toMatchSnapshot();
});
