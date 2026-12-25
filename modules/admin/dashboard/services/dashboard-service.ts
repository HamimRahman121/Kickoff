import { and, count, desc, eq, gte, ilike, or, sql, sum } from "drizzle-orm";
import { inventory, orders } from "@/shared/api/schema";
import type { DB } from "@/shared/api/http";
import { authorize } from "@/modules/auth/services/auth-service";
import { catalog } from "@/modules/store/constants/catalog";
import { z } from "zod";

const filters = z.object({
  view: z.enum(["overview", "orders", "inventory"]).catch("overview"),
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).max(100000).catch(1),
  stock: z.enum(["all", "low", "out"]).catch("all"),
  zone: z.enum(["all", "dhaka", "outside"]).catch("all"),
  days: z.enum(["7", "30"]).catch("7"),
});
export async function dashboard(
  db: DB,
  token: string | undefined,
  params: unknown,
) {
  const user = await authorize(db, token, "orders:all", "admin");
  const options = filters.parse(params);
  const { view, q, zone, days } = options;
  const span = Number(days);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Dhaka",
  }).format(new Date());
  const start = new Date(today + "T00:00:00+06:00");
  start.setUTCDate(start.getUTCDate() - span + 1);
  const pattern = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
  const where =
    view === "orders"
      ? and(
          zone === "all"
            ? undefined
            : eq(sql`${orders.details}->>'zone'`, zone),
          q
            ? or(
                ilike(sql`${orders.id}::text`, pattern),
                ilike(sql`${orders.details}->>'name'`, pattern),
                ilike(sql`${orders.details}->>'phone'`, pattern),
              )
            : undefined,
        )
      : undefined;
  const size = view === "overview" ? 6 : 15;
  const [counts] =
    view === "orders"
      ? await db.select({ n: count() }).from(orders).where(where)
      : [{ n: 0 }];
  const pages = Math.max(1, Math.ceil(counts.n / size));
  const page = Math.min(options.page, pages);
  const recent =
    view === "inventory"
      ? []
      : await db
          .select()
          .from(orders)
          .where(where)
          .orderBy(desc(orders.created), desc(orders.id))
          .limit(size)
          .offset((page - 1) * size);
  const variants = view === "orders" ? [] : await db.select().from(inventory);
  const products = variants
    .map((row) => ({ ...catalog.find((p) => p.sku === row.sku), ...row }))
    .sort((a, b) => a.stock - b.stock || a.sku.localeCompare(b.sku));
  const day = sql<string>`to_char(${orders.created} at time zone 'Asia/Dhaka','YYYY-MM-DD')`;
  const totals =
    view === "overview"
      ? await db
          .select({ day, n: count(), amount: sum(orders.total) })
          .from(orders)
          .where(gte(orders.created, start))
          .groupBy(day)
      : [];
  const series = Array.from({ length: span }, (_, i) => {
    const date = new Date(start.getTime() + 21600000 + i * 86400000)
      .toISOString()
      .slice(0, 10);
    const row = totals.find((t) => t.day === date);
    return {
      date,
      orders: Number(row?.n ?? 0),
      value: Number(row?.amount ?? 0),
    };
  });
  return {
    user,
    options: { ...options, page },
    pages,
    count: counts.n,
    recent,
    products,
    series,
  };
}
