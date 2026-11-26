import { expect, test } from "vitest";
import { render } from "vitest-browser-react";

import Card from "~/components/card";

test("should match snapshot", async () => {
  const { container } = await render(<Card>Card children</Card>);

  expect(container).toMatchSnapshot();
});
