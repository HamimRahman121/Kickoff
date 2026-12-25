import { sql } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { catalog } from "@/modules/store/constants/catalog";
import { inventory } from "./schema";
export async function setup(db: PgDatabase<any>) {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`CREATE TABLE IF NOT EXISTS inventory (sku text PRIMARY KEY, price integer NOT NULL CHECK(price>0), stock integer NOT NULL CHECK(stock>=0))`,
    );
    await tx.execute(
      sql`CREATE TABLE IF NOT EXISTS orders (id uuid PRIMARY KEY,details jsonb NOT NULL,total integer NOT NULL CHECK(total>0),created timestamptz NOT NULL DEFAULT now())`,
    );
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS users (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE, name text NOT NULL,
      password_hash text NOT NULL, role text NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','admin'))
    )`);
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS pending_emails (
      email text PRIMARY KEY, digest text NOT NULL UNIQUE, expires timestamptz NOT NULL
    )`);
    await tx.execute(
      sql`CREATE INDEX IF NOT EXISTS pending_expiry ON pending_emails(expires)`,
    );
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS verified_emails (
      user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      email text NOT NULL, verified_at timestamptz NOT NULL DEFAULT now()
    )`);
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS sessions (
      digest text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires timestamptz NOT NULL
    )`);
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS auth_attempts (
      key text PRIMARY KEY, count integer NOT NULL, expires timestamptz NOT NULL
    )`);
    await tx.execute(
      sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES users(id) ON DELETE SET NULL`,
    );
    await tx.execute(
      sql`CREATE INDEX IF NOT EXISTS orders_owner_created ON orders(user_id,created DESC)`,
    );
    await tx.execute(
      sql`CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires)`,
    );
    await tx.execute(
      sql`CREATE INDEX IF NOT EXISTS attempt_expiry ON auth_attempts(expires)`,
    );
    await tx
      .insert(inventory)
      .values(catalog.map(({ sku, stock, price }) => ({ sku, stock, price })))
      .onConflictDoNothing();
  });
}
