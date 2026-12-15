import { z } from "zod";
export const inventorySchema = z
  .strictObject({
    sku: z.string().trim().min(1).max(40),
    expected: z
      .strictObject({ price: z.int().positive(), stock: z.int().nonnegative() })
      .optional(),
    price: z.int().min(1).max(1000000).optional(),
    stock: z.int().min(0).max(1000000).optional(),
  })
  .refine((data) => data.price !== undefined || data.stock !== undefined);
