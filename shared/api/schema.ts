import {
  pgTable,
  text,
  integer,
  jsonb,
  uuid,
  timestamp,
} from "drizzle-orm/pg-core";
import type { Order } from "@/contracts/store/F0001-checkout/order.types";
export const inventory = pgTable("inventory", {
  sku: text().primaryKey(),
  price: integer().notNull(),
  stock: integer().notNull(),
});
import { roles } from "@/shared/constants/permissions";
export const users = pgTable("users", {
  id: uuid().defaultRandom().primaryKey(),
  email: text().notNull().unique(),
  name: text().notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text({ enum: roles }).notNull().default("customer"),
});
export const sessions = pgTable("sessions", {
  digest: text().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp({ withTimezone: true }).notNull(),
});
export const attempts = pgTable("auth_attempts", {
  key: text().primaryKey(),
  count: integer().notNull(),
  expires: timestamp({ withTimezone: true }).notNull(),
});
export const orders = pgTable("orders", {
  id: uuid().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  details: jsonb().$type<Order>().notNull(),
  total: integer().notNull(),
  created: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const pendingEmails = pgTable("pending_emails", {
  email: text().primaryKey(),
  digest: text().notNull().unique(),
  expires: timestamp({ withTimezone: true }).notNull(),
});
export const verifiedEmails = pgTable("verified_emails", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  email: text().notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
