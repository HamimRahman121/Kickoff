import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import { attempts, users, sessions } from "@/shared/api/schema";
import { ApiError, type DB } from "@/shared/api/http";
import type { Credentials } from "@/contracts/auth/F0001-session/sign-in.types";
import type { Registration } from "@/contracts/auth/F0001-session/sign-up.types";
import {
  userSchema,
  type SessionUser,
} from "@/contracts/auth/F0001-session/session-info.types";
import {
  permissions,
  type RoleName,
  type Permission,
} from "@/shared/constants/permissions";

const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
export async function createAccount(
  db: DB,
  input: Registration,
  role: RoleName = "customer",
) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(input.password, salt);
  const [row] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash: salt + ":" + hash.toString("hex"),
      role,
    })
    .onConflictDoNothing()
    .returning();
  if (!row) throw new ApiError(409, "account_unavailable");
  return userSchema.parse(row);
}
export async function authenticate(db: DB, { email, password }: Credentials) {
  const [row] = await db.select().from(users).where(eq(users.email, email));
  const [salt, hash] = row?.passwordHash.split(":") ?? [
    "0".repeat(32),
    "0".repeat(128),
  ];
  const actual = await derive(password, salt);
  if (!timingSafeEqual(actual, Buffer.from(hash, "hex")) || !row)
    throw new ApiError(401, "invalid_credentials");
  return userSchema.parse(row);
}
export async function throttle(
  db: DB,
  email: string,
  action: "register" | "login",
) {
  const now = new Date();
  await db.delete(attempts).where(lte(attempts.expires, now));
  const [bucket] = await db
    .insert(attempts)
    .values({
      key: digest(action + ":" + email),
      count: 1,
      expires: new Date(now.getTime() + 600000),
    })
    .onConflictDoUpdate({
      target: attempts.key,
      set: { count: sql`${attempts.count}+1` },
    })
    .returning();
  if (bucket.count > 8) throw new ApiError(429, "try_later");
}
export async function issue(db: DB, userId: string, previous?: string) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 7 * 86400000);
  await db.transaction(async (tx) => {
    await tx.delete(sessions).where(lte(sessions.expires, new Date()));
    if (previous) await revoke(tx, previous);
    await tx
      .insert(sessions)
      .values({ digest: digest(token), userId, expires });
  });
  return { token, expires };
}
export async function revoke(db: DB, token: string) {
  await db.delete(sessions).where(eq(sessions.digest, digest(token)));
}
export async function identify(
  db: DB,
  token?: string,
): Promise<SessionUser | null> {
  if (!token) return null;
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(eq(sessions.digest, digest(token)), gt(sessions.expires, new Date())),
    );
  if (!row) throw new ApiError(401, "invalid_session");
  return row;
}
export async function authorize(
  db: DB,
  token?: string,
  permission?: Permission,
) {
  const user = await identify(db, token);
  if (!user) throw new ApiError(401, "sign_in_required");
  const allowed: readonly Permission[] = permissions[user.role];
  if (permission && !allowed.includes(permission))
    throw new ApiError(403, "forbidden");
  return user;
}
