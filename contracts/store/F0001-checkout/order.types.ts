import { z } from "zod";
import { zoneIds } from "@/modules/store/constants/delivery";
export const mobileSchema = z
  .string()
  .max(36)
  .transform((value) =>
    value
      .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
      .replace(/[\s()-]/g, "")
      .replace(/^\+?880/, "0"),
  )
  .pipe(
    z
      .string()
      .regex(
        /^01[3-9]\d{8}$/,
        "Enter a Bangladeshi mobile number, e.g. 01712345678.",
      ),
  );
export const shippingSchema = z.strictObject({
  zone: z.enum(zoneIds),
  district: z.string().trim().min(2, "Enter your district.").max(60),
  name: z.string().trim().min(2, "Enter your full name.").max(90),
  phone: mobileSchema,
  address: z
    .string()
    .trim()
    .min(10, "Include your road or village, area and thana.")
    .max(400),
});
export const orderSchema = shippingSchema
  .extend({
    id: z.uuid(),
    deliveryFee: z.int().nonnegative(),
    payment: z.literal("cod"),
    lines: z
      .array(
        z.strictObject({
          sku: z.string().min(1).max(40),
          quantity: z.int().min(1).max(10),
          price: z.int().positive().max(1000000),
        }),
      )
      .min(1)
      .max(40)
      .refine((rows) => new Set(rows.map((r) => r.sku)).size === rows.length),
  })
  .refine((data) => data.zone !== "dhaka" || data.district === "Dhaka", {
    path: ["district"],
    message: "Dhaka city requires Dhaka district.",
  });
export const receiptSchema = z.object({
  id: z.uuid(),
  total: z.int().positive(),
  deliveryFee: z.int().nonnegative(),
  zone: z.enum(zoneIds),
});
export type Receipt = z.infer<typeof receiptSchema>;
export type Order = z.infer<typeof orderSchema>;
