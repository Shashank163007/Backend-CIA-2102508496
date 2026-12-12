import { z } from "zod";
import { nextStates, orderStates } from "../constants/states.js";
export const obj = z.strictObject,
  id = z.uuid(),
  params = obj({ id }),
  str = z.string().trim().min(1).max(120),
  slug = str.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const bool = z
  .enum(["true", "false"])
  .transform((x) => x === "true")
  .optional();
const num = z.coerce.number().int().nonnegative().max(1e9);
export const page = obj({
  page: num.min(1).default(1),
  limit: num.min(1).max(100).default(20),
});
export const catalogue = page.extend({
  q: str.optional(),
  category: slug.optional(),
  minPrice: num.optional(),
  maxPrice: num.optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "name"]).default("newest"),
  inStock: bool,
});
export const adminCatalogue = catalogue.extend({ isActive: bool });
const phone = str.regex(/^\+?[0-9]{7,15}$/);
export const profile = obj({ fullName: str, phone: phone.nullable() });
export const address = obj({
  recipientName: str,
  phone,
  line1: str,
  line2: str.nullable().optional(),
  city: str,
  state: str,
  postalCode: str.regex(/^\d{6}$/),
});
export const partial = (s) =>
  s.partial().refine((v) => Object.keys(v).length > 0);
export const quantity = z.int().min(1).max(999);
export const quote = obj({
  addressId: id,
  deliveryType: z.enum(["standard", "express"]),
});
export const order = quote.extend({
  paymentMethod: z.literal("cod"),
  expectedTotalPaise: z.int().nonnegative().optional(),
});
export const orders = page.extend({ status: z.enum(orderStates).optional() });
const state = z.enum(Object.keys(nextStates));
export const shipments = page.extend({
  status: state.optional(),
  q: str.optional(),
});
export const transition = obj({
  status: state,
  expectedStatus: state,
  location: str.regex(/^[\p{L}\p{M} .'-]+$/u).optional(),
  publicMessage: str.optional(),
  internalRemarks: str.optional(),
  cashReceived: z.boolean().optional(),
});
export const category = obj({ name: str, slug });
const price = z.int().min(0).max(1e9);
export const product = obj({
  categoryId: id,
  sku: str,
  slug,
  name: str,
  brand: str.nullable().optional(),
  description: str.max(5000),
  specifications: z.record(str, z.json()).optional(),
  pricePaise: price,
  originalPricePaise: price.nullable().optional(),
  isActive: z.boolean(),
});
export const inventory = page.extend({
  warehouseId: id.optional(),
  lowStock: bool,
  q: str.optional(),
});
export const adjust = obj({
  productId: id,
  warehouseId: id,
  delta: z
    .int()
    .min(-1e9)
    .max(1e9)
    .refine((x) => x !== 0),
  reason: str,
});
