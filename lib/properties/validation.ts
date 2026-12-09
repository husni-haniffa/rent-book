import { z } from "zod";
import type { PropertyInput } from "./types";

export const propertyNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a property name.")
  .max(120, "Property names must be 120 characters or fewer.");

export const propertyAddressSchema = z
  .string()
  .trim()
  .min(1, "Enter the property address.")
  .max(500, "Property addresses must be 500 characters or fewer.");

export const propertyNotesSchema = z
  .string()
  .max(2000, "Notes must be 2,000 characters or fewer.");

export const propertyFormSchema = z.object({
  name: propertyNameSchema,
  address: propertyAddressSchema,
  notes: propertyNotesSchema,
});

export const propertyInputSchema = z.object({
  name: propertyNameSchema,
  address: propertyAddressSchema,
  notes: propertyNotesSchema.nullable().optional(),
});

export function parsePropertyInput(value: unknown) {
  const parsed = propertyInputSchema.safeParse(value);

  if (!parsed.success) {
    return {
      success: false as const,
      message: parsed.error.issues[0]?.message ?? "Check the property details and try again.",
    };
  }

  const data: PropertyInput = {
    name: parsed.data.name,
    address: parsed.data.address,
    notes: parsed.data.notes?.trim() || null,
  };

  return { success: true as const, data };
}
