import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";

import Footer from "~/components/footer";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("should match snapshot", async () => {
  vi.setSystemTime(new Date(1998, 0, 31));

  const { container } = await render(<Footer />);

  expect(container).toMatchSnapshot();
});
