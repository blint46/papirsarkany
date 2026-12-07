import type { CartItem } from "./validation-schemas";

export type CatalogDiameter = {
  _key?: string;
  diameter?: string | number;
  pricePerMeter?: number;
  lengths?: number[];
};

export type CatalogProduct = {
  _id: string;
  _type: "kite" | "rod" | "reel" | "twine";
  name?: string;
  price?: number;
  pricePerMeter?: number;
  diameters?: CatalogDiameter[];
  packageInfo?: { x: number; y: number; z: number; weight: number };
};

export type PricedCartItem = CartItem & {
  authoritativePrice: number;
  lineTotal: number;
};

export class CartValidationError extends Error {}

function findDiameter(
  product: CatalogProduct,
  item: CartItem,
): CatalogDiameter | undefined {
  const variant = item.variant;
  if (!product.diameters?.length || !variant) {
    return undefined;
  }

  return product.diameters.find(
    (candidate) =>
      (variant.diameterKey !== undefined &&
        candidate._key === variant.diameterKey) ||
      (variant.diameter !== undefined &&
        String(candidate.diameter) === String(variant.diameter)),
  );
}

/** Recomputes a gross unit price from Sanity; never trusts the cart's price. */
export function resolveUnitPrice(
  product: CatalogProduct,
  item: CartItem,
): number | null {
  const productType = item.productType ?? product._type;

  if (productType === "kite" || productType === "reel") {
    return typeof product.price === "number" && product.price > 0
      ? product.price
      : null;
  }

  if (productType === "rod") {
    const diameter = findDiameter(product, item);
    const lengthCm = item.variant?.lengthCm;

    if (
      !diameter ||
      !lengthCm ||
      !diameter.lengths?.includes(lengthCm) ||
      typeof diameter.pricePerMeter !== "number" ||
      diameter.pricePerMeter <= 0
    ) {
      return null;
    }

    return diameter.pricePerMeter * Math.ceil(lengthCm / 100);
  }

  if (productType === "twine") {
    const diameter = findDiameter(product, item);
    const meters = item.variant?.meters;

    if (
      !diameter ||
      !meters ||
      typeof diameter.pricePerMeter !== "number" ||
      diameter.pricePerMeter <= 0
    ) {
      return null;
    }

    return diameter.pricePerMeter * Math.ceil(meters);
  }

  return null;
}

/**
 * Validates the submitted cart against the current catalogue and returns the
 * authoritative line totals. A stale or tampered cart is rejected before any
 * Order or payment is created.
 */
export function priceCart(
  cart: CartItem[],
  catalog: CatalogProduct[],
): PricedCartItem[] {
  if (cart.length === 0) {
    throw new CartValidationError("A kosár üres.");
  }

  const seen = new Set<string>();

  return cart.map((item) => {
    const key = `${item._id}:${JSON.stringify(item.variant ?? null)}`;
    if (item.quantity <= 0 || !Number.isInteger(item.quantity)) {
      throw new CartValidationError(`Érvénytelen mennyiség: ${item.name}.`);
    }
    if (seen.has(key)) {
      throw new CartValidationError(
        `A kosárban több azonos tétel szerepel: ${item.name}.`,
      );
    }
    seen.add(key);

    const product = catalog.find((candidate) => candidate._id === item._id);
    if (!product) {
      throw new CartValidationError(`A termék már nem kapható: ${item.name}.`);
    }

    const authoritativePrice = resolveUnitPrice(product, item);
    if (authoritativePrice === null) {
      throw new CartValidationError(
        `Hiányzó vagy érvénytelen termékváltozat: ${item.name}. Kérlek, add hozzá újra a kosárhoz.`,
      );
    }

    return {
      ...item,
      authoritativePrice,
      lineTotal: authoritativePrice * item.quantity,
    };
  });
}
