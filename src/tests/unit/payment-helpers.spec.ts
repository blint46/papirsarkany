import { expect, test } from "vitest";
import type { CatalogProduct } from "~/lib/catalog-pricing";
import {
  CartValidationError,
  priceCart,
  resolveUnitPrice,
} from "~/lib/catalog-pricing";
import { splitGross, toStripeMinorUnits } from "~/lib/money";
import type { CartItem } from "~/lib/validation-schemas";

const kite: CatalogProduct = {
  _id: "kite-1",
  _type: "kite",
  price: 12500,
};

const rod: CatalogProduct = {
  _id: "rod-1",
  _type: "rod",
  diameters: [
    {
      _key: "d1",
      diameter: "5",
      pricePerMeter: 1200,
      lengths: [150, 200],
    },
  ],
};

function cartItem(overrides: Partial<CartItem>): CartItem {
  return {
    _id: "kite-1",
    name: "Sárkány",
    price: 12500,
    quantity: 1,
    packageInfo: { x: 1, y: 2, z: 3, weight: 4 },
    ...overrides,
  };
}

test("Stripe HUF charges use two decimal minor units", () => {
  expect(toStripeMinorUnits(10000)).toBe(1000000);
  expect(toStripeMinorUnits(12500)).toBe(1250000);
});

test("B2C VAT splits the charged gross amount gross-first", () => {
  expect(splitGross(12700, false)).toEqual({
    net: 10000,
    vat: 2700,
    gross: 12700,
  });
  expect(splitGross(10000, false)).toEqual({
    net: 7874,
    vat: 2126,
    gross: 10000,
  });
});

test("B2B VAT split rounds net-first and still sums to the charged gross", () => {
  const result = splitGross(10000, true);

  expect(result.net + result.vat).toBe(10000);
  expect(Math.round((result.net * 27) / 100)).toBe(result.vat);
});

test("catalog pricing recomputes rod prices from structured variants", () => {
  const item = cartItem({
    _id: "rod-1",
    name: "Rúd (5 mm - 150 cm)",
    price: 1,
    productType: "rod",
    variant: { diameterKey: "d1", lengthCm: 150 },
  });

  expect(resolveUnitPrice(rod, item)).toBe(2400);
  expect(priceCart([item], [rod])[0].lineTotal).toBe(2400);
});

test("catalog pricing rejects tampered or stale cart lines", () => {
  expect(
    priceCart([cartItem({ price: 1 })], [kite])[0].authoritativePrice,
  ).toBe(12500);

  expect(() =>
    priceCart([cartItem({ _id: "missing", name: "Hiányzó" })], [kite]),
  ).toThrow(CartValidationError);

  expect(() =>
    priceCart(
      [
        cartItem({
          _id: "rod-1",
          productType: "rod",
          variant: { diameterKey: "d1", lengthCm: 999 },
        }),
      ],
      [rod],
    ),
  ).toThrow(CartValidationError);
});
