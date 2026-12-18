import { z } from "zod";

const optionalTrimmedString = (maxLength: number) =>
  z.string().trim().max(maxLength).optional();

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address")
  .optional()
  .or(z.literal(""));

export const createShopValidation = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Shop name must be at least 2 characters")
    .max(100, "Shop name must be at most 100 characters"),
  logo: optionalTrimmedString(500),
  phone: optionalTrimmedString(30),
  alternativePhone: optionalTrimmedString(30),
  email: optionalEmail,
  address: optionalTrimmedString(300),
  city: optionalTrimmedString(100),
  website: optionalTrimmedString(200),
  receiptFooter: optionalTrimmedString(200),
});

export const updateShopValidation = createShopValidation.partial();