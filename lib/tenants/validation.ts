import { z } from "zod";

const moneyInputSchema = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d{1,2})?$/, "Enter an amount with up to 2 decimal places.")
  .refine((value) => Number(value) > 0, "Rent must be greater than zero.")
  .refine(
    (value) => Number(value) <= 9_999_999_999.99,
    "Rent exceeds the maximum supported amount.",
  )
  .transform(Number);

const depositInputSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^\d+(?:\.\d{1,2})?$/.test(value),
    "Enter a deposit with up to 2 decimal places.",
  )
  .refine(
    (value) => value === "" || Number(value) <= 9_999_999_999.99,
    "Deposit exceeds the maximum supported amount.",
  )
  .transform((value) => (value === "" ? null : Number(value)));

const tenantDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the tenant's name.")
    .max(120, "Names must be 120 characters or fewer."),
  phone: z
    .string()
    .trim()
    .max(40, "Phone numbers must be 40 characters or fewer.")
    .transform((value) => value || null),
  rentAmount: moneyInputSchema,
  rentPeriod: z.enum(["monthly", "daily"]),
  securityDeposit: depositInputSchema,
  startDate: z.iso.date("Choose a valid move-in date."),
  notes: z.string().trim().max(2000, "Notes must be 2,000 characters or fewer."),
});

const plannedLeaseEndSchema = z.iso
  .date("Choose a valid planned move-out date.")
  .nullable()
  .optional();

function validateLeaseDate(
  value: { startDate: string; lease_end_date?: string | null },
  context: z.RefinementCtx,
) {
  if (value.lease_end_date && value.lease_end_date < value.startDate) {
    context.addIssue({
      code: "custom",
      path: ["lease_end_date"],
      message: "Planned move-out cannot be before the move-in date.",
    });
  }
}

export const tenantCreateSchema = tenantDetailsSchema
  .extend({
    propertyId: z.uuid("Choose a property."),
    lease_end_date: plannedLeaseEndSchema,
  })
  .strict()
  .superRefine(validateLeaseDate);

export const tenantUpdateSchema = tenantDetailsSchema
  .extend({ lease_end_date: plannedLeaseEndSchema })
  .strict()
  .superRefine(validateLeaseDate);

export const tenantFormSchema = tenantDetailsSchema
  .extend({
    propertyId: z.uuid("Choose a property."),
    leaseEndDate: z.union([z.literal(""), z.iso.date()]),
  })
  .superRefine((value, context) => {
    if (value.leaseEndDate && value.leaseEndDate < value.startDate) {
      context.addIssue({
        code: "custom",
        path: ["leaseEndDate"],
        message: "Planned move-out cannot be before the move-in date.",
      });
    }
  });

export const tenantEndSchema = z
  .object({
    endedOn: z.iso.date("Choose a valid actual move-out date."),
  })
  .strict();

export const tenantNameSchema = tenantDetailsSchema.shape.name;
export const tenantPhoneSchema = tenantDetailsSchema.shape.phone;
export const tenantRentAmountSchema = moneyInputSchema;
export const tenantDepositSchema = depositInputSchema;
export const tenantStartDateSchema = tenantDetailsSchema.shape.startDate;
export const tenantLeaseEndDateSchema = z.union([
  z.literal(""),
  z.iso.date("Choose a valid planned move-out date."),
]);
export const tenantNotesSchema = tenantDetailsSchema.shape.notes;
