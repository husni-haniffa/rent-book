import { z } from "zod";

const paymentAmountSchema = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d{1,2})?$/, "Enter an amount with up to 2 decimal places.")
  .refine((value) => Number(value) > 0, "Payment must be greater than zero.")
  .refine(
    (value) => Number(value) <= 9_999_999_999.99,
    "Payment exceeds the maximum supported amount.",
  );

export const recordPaymentSchema = z
  .object({
    amount: paymentAmountSchema,
    paidOn: z.iso.date("Choose a valid payment date."),
    paymentMethod: z.enum(["cash", "bank"]),
    notes: z.string().trim().max(2000, "Notes must be 2,000 characters or fewer."),
  })
  .strict();

export const paymentAmountFieldSchema = paymentAmountSchema;
export const paymentDateFieldSchema = z.iso.date("Choose a valid payment date.");
