import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const localPath = resolve(process.cwd(), "shared/api/.pgdata");
export function databaseConfigured() {
  return (
    Boolean(process.env.DATABASE_URL) ||
    (process.env.NODE_ENV === "development" &&
      existsSync(localPath + "/PG_VERSION"))
  );
}
async function connect(allowLocal: boolean) {
  if (process.env.DATABASE_URL) {
    const client = postgres(process.env.DATABASE_URL, {
      max: 6,
      connect_timeout: 5,
      prepare: false,
    });
    return { db: drizzle(client), close: () => client.end(), local: false };
  }
  if (!allowLocal)
    throw Error(
      "Set DATABASE_URL to a PostgreSQL connection string for production.",
    );
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: embedded } = await import("drizzle-orm/pglite");
  const client = new PGlite(localPath);
  await client.waitReady;
  const db = embedded(client);
  // Upgrade persistent development databases on the same connection as the dev server.
  if (process.env.NODE_ENV === "development") {
    const { setup } = await import("./setup");
    await setup(db);
  }
  return { db, close: () => client.close(), local: true };
}

// Share a single local database across Next.js dev reloads and API routes.
const state = globalThis as typeof globalThis & {
  kickoffConnection?: ReturnType<typeof connect>;
};
export function connection(
  allowLocal = process.env.NODE_ENV === "development",
) {
  return (state.kickoffConnection ??= connect(allowLocal));
}
export async function database() {
  if (!databaseConfigured())
    throw Error("Run pnpm db:init before starting development.");
  return (await connection()).db;
}
