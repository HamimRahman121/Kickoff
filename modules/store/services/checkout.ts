import { and, eq, gte, sql } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { inventory, orders } from "@/shared/api/schema";
import { orderSchema } from "@/contracts/store/F0001-checkout/order.types";
import { catalog } from "../constants/catalog";
import { isDeepStrictEqual } from "node:util";
import { delivery } from "../constants/delivery";
export class Conflict extends Error {
  constructor(reason = "inventory_changed") {
    super(reason);
  }
}
export async function checkout(
  db: PgDatabase<any>,
  input: unknown,
  userId: string | null = null,
) {
  const details = orderSchema.parse(input);
  const { id, lines, zone, deliveryFee } = details;
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${id}))`);
    const [previous] = await tx.select().from(orders).where(eq(orders.id, id));
    if (previous) {
      if (
        previous.userId !== userId ||
        !isDeepStrictEqual(previous.details, details)
      )
        throw new Conflict("order_already_used");
      return { id, total: previous.total, zone, deliveryFee };
    }
    const fee = delivery[zone].fee;
    if (fee !== deliveryFee) throw new Conflict("delivery_changed");
    let total = fee;
    for (const line of [...lines].sort((a, b) => a.sku.localeCompare(b.sku))) {
      if (!catalog.some((p) => p.sku === line.sku)) throw new Conflict();
      const [row] = await tx
        .update(inventory)
        .set({ stock: sql`${inventory.stock}-${line.quantity}` })
        .where(
          and(
            eq(inventory.sku, line.sku),
            eq(inventory.price, line.price),
            gte(inventory.stock, line.quantity),
          ),
        )
        .returning();
      if (!row) throw new Conflict();
      total += row.price * line.quantity;
    }
    await tx.insert(orders).values({ id, details, total, userId });
    return { id, total, zone, deliveryFee: fee };
  });
}
