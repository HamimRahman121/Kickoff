import { desc, eq } from "drizzle-orm";
import { orders } from "@/shared/api/schema";
import type { DB } from "@/shared/api/http";
import { authorize } from "./auth-service";
export async function accountData(db: DB, token: string, page: number) {
  const user = await authorize(db, token, "orders:own");
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.created), desc(orders.id))
    .limit(11)
    .offset((page - 1) * 10);
  return { user, orders: rows.slice(0, 10), more: rows.length > 10 };
}
