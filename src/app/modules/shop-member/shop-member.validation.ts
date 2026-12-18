import { z } from "zod";

const assignableRoleSchema = z.enum(["ADMIN", "MEMBER"]);
const memberStatusSchema = z.enum([
  "ACTIVE",
  "PENDING_INVITE",
  "PENDING_REQUEST",
  "SUSPENDED",
]);

export const addShopMemberValidation = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  role: assignableRoleSchema.default("MEMBER"),
  designation: z.string().trim().max(80).optional(),
  salary: z.coerce.number().min(0, "Salary cannot be negative").optional(),
  joiningDate: z.coerce.date().optional(),
  activateImmediately: z.boolean().optional().default(true),
});

export const updateShopMemberValidation = z.object({
  role: assignableRoleSchema.optional(),
  status: memberStatusSchema.optional(),
  designation: z.string().trim().max(80).nullable().optional(),
  salary: z.coerce.number().min(0, "Salary cannot be negative").nullable().optional(),
  joiningDate: z.coerce.date().nullable().optional(),
});

export const joinShopRequestValidation = z.object({
  joinCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Valid join code is required")
    .max(20),
});
export const deactivateShopMemberValidation = z.object({
  reason: z.string().trim().max(200).optional(),
});