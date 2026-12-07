import { z } from "zod";
import { unformatPhoneNumber } from "./formatters";
import { PAYMENT_MODES, SHIPPING_MODES } from "./order-values";
import type { WithImageAsset } from "./types";

export const cartVariantSchema = z.object({
  diameterKey: z.string().optional(),
  diameter: z.union([z.string(), z.number()]).optional(),
  lengthCm: z.number().positive().optional(),
  meters: z.number().positive().optional(),
});

export type CartVariant = z.infer<typeof cartVariantSchema>;

export const cartItemValidationSchema = z.object({
  _id: z.string().min(1, "Hiányzó termék azonosító."),
  name: z.string().min(1, "Hiányzó név"),
  price: z.number().positive("Érvénytelen ár"),
  productType: z.enum(["kite", "rod", "reel", "twine"]).optional(),
  variant: cartVariantSchema.optional(),
  packageInfo: z.object(
    {
      x: z.number().positive("Hiányzó vagy érvénytelen csomag információk"),
      y: z.number().positive("Hiányzó vagy érvénytelen csomag információk"),
      z: z.number().positive("Hiányzó vagy érvénytelen csomag információk"),
      weight: z
        .number()
        .positive("Hiányzó vagy érvénytelen csomag információk"),
    },
    { message: "Hiányzó vagy érvénytelen csomag információk" },
  ),
  quantity: z.number().int().positive("Érvénytelen mennyiség").max(1000),
});

export const cartRequestSchema = z
  .array(cartItemValidationSchema)
  .min(1, "A kosár üres.");

type CartItemFields = z.infer<typeof cartItemValidationSchema>;

export type CartItem = Omit<CartItemFields, "image"> & {
  image?: WithImageAsset<CartItemFields>["image"];
};

export const orderFormSchema = [
  z
    .object({
      email: z.string().min(1, "Kötelező mező").email("Érvénytelen email cím"),
      firstName: z.string().min(1, "Kötelező mező"),
      lastName: z.string().min(1, "Kötelező mező"),
      phoneNumber: z
        .string()
        .transform((val) => unformatPhoneNumber(val))
        .pipe(
          z
            .string()
            .min(1, "Kötelező mező")
            .regex(
              /^(\+36)(20|30|31|70|50|51)\d{7}$/,
              "Érvényes magyar telefonszámnak kell lennie +36 formátumban pl.: +36 20 123 4567",
            ),
        ),
      shippingOption: z.enum(SHIPPING_MODES, {
        message: "Kérlek válassz egy szállítási módot!",
      }),

      shippingPostcode: z.string().optional(), // validation handled in superRefine
      shippingCity: z.string().optional(),
      shippingAddress: z.string().optional(),
      shippingSubaddress: z.string().optional(),
    })
    .superRefine((val, ctx) => {
      if (
        val.shippingOption === "Foxpost" &&
        (!val.shippingPostcode || !val.shippingCity || !val.shippingAddress)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.too_small,
          path: ["shippingCity"],
          minimum: 1,
          message: "Kérlek válassz egy automatát",
          inclusive: false,
          type: "string",
        });
      }

      if (val.shippingOption === "Post") {
        if (!val.shippingPostcode) {
          ctx.addIssue({
            code: z.ZodIssueCode.too_small,
            path: ["shippingPostcode"],
            minimum: 1,
            message: "Kötelező mező",
            inclusive: false,
            type: "string",
          });
        }

        if (!val.shippingCity) {
          ctx.addIssue({
            code: z.ZodIssueCode.too_small,
            path: ["shippingCity"],
            minimum: 1,
            message: "Kötelező mező",
            inclusive: false,
            type: "string",
          });
        }

        if (!val.shippingAddress) {
          ctx.addIssue({
            code: z.ZodIssueCode.too_small,
            path: ["shippingAddress"],
            minimum: 1,
            message: "Kötelező mező",
            inclusive: false,
            type: "string",
          });
        }

        return false;
      }
      return true;
    }),
  z
    .object({
      paymentOption: z.enum(PAYMENT_MODES, {
        message: "Kérlek válassz egy fizetési módot!",
      }),

      isSameAdressAsShipping: z.boolean(),

      billingPostcode: z.string().min(1, "Kötelező mező"),
      billingCity: z.string().min(1, "Kötelező mező"),
      billingAddress: z.string().min(1, "Kötelező mező"),
      billingSubaddress: z.string().optional(),

      isCompany: z.boolean().default(false),
      companyName: z.string().optional(),
      taxId: z.string().optional(),
    })
    .superRefine((value, ctx) => {
      if (!value.isCompany) {
        return;
      }

      if (!value.companyName?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["companyName"],
          message: "Céges vásárláshoz kötelező a cég neve",
        });
      }

      if (
        !value.taxId?.trim() ||
        !/^(\d{8}-\d-\d{2}|HU\d{8})$/.test(value.taxId.trim())
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["taxId"],
          message: "Érvénytelen adószám formátum (pl. 12345678-1-23)",
        });
      }
    }),
  z.object({
    comment: z.string().optional(),
  }),
  z.object({}),
] as const;

export const mergedFormSchemaObject = z.intersection(
  z.intersection(
    z.intersection(orderFormSchema[0], orderFormSchema[1]),
    orderFormSchema[2],
  ),
  orderFormSchema[3],
);

export type OrderForm = z.infer<typeof mergedFormSchemaObject>;

export const checkoutRequestSchema = z.object({
  formData: mergedFormSchemaObject,
  cart: cartRequestSchema,
  shippingFee: z.number().nonnegative().default(0),
  billingFee: z.number().nonnegative().default(0),
  foxpostOperatorId: z.string().optional(),
});

export type CheckoutRequestBody = z.infer<typeof checkoutRequestSchema>;
