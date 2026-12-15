import { eq, and } from "drizzle-orm";
import { inventorySchema } from "@/contracts/admin/F0003-inventory/update-inventory.types";
import { ApiError, type DB } from "@/shared/api/http";
import { inventory } from "@/shared/api/schema";
export async function updateInventory(db: DB, input: unknown) {
  const { sku, expected, ...changes } = inventorySchema.parse(input);
  const [row] = await db
    .update(inventory)
    .set(changes)
    .where(
      and(
        eq(inventory.sku, sku),
        expected ? eq(inventory.stock, expected.stock) : undefined,
        expected ? eq(inventory.price, expected.price) : undefined,
      ),
    )
    .returning();
  if (!row && expected) throw new ApiError(409, "stale_inventory");
  if (!row) throw new ApiError(404, "sku_not_found");
  return row;
}
