import { desc, eq } from "drizzle-orm";
import { orders } from "@/shared/api/schema";
import { ApiError, endpoint, json, body } from "@/shared/api/http";
import { tokenOf } from "@/modules/auth/handlers/session.handlers";
import { authorize, identify } from "@/modules/auth/services/auth-service";
import { orderQuery } from "@/contracts/store/F0001-checkout/list-orders.types";
import { checkout, Conflict } from "../services/checkout";
export const submitOrder = endpoint(async (req, db) => {
  const user = await identify(db, tokenOf(req));
  try {
    return json(await checkout(db, await body(req), user?.id));
  } catch (error) {
    if (error instanceof Conflict) throw new ApiError(409, error.message);
    throw error;
  }
});
export function listOrders(scope: "own" | "all") {
  return endpoint(async (req, db) => {
    const role = scope === "own" ? "customer" : "admin";
    const user = await authorize(
      db,
      tokenOf(req, role),
      scope === "own" ? "orders:own" : "orders:all",
      role,
    );
    const { limit, offset } = orderQuery.parse(
      Object.fromEntries(req.nextUrl.searchParams),
    );
    const rows = await db
      .select()
      .from(orders)
      .where(scope === "own" ? eq(orders.userId, user.id) : undefined)
      .orderBy(desc(orders.created), desc(orders.id))
      .limit(limit)
      .offset(offset);
    return json({ orders: rows, limit, offset });
  });
}
