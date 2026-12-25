import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import { attempts, users, sessions, verifiedEmails } from "@/shared/api/schema";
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
export async function encodePassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await derive(password, salt)).toString("hex");
}
export async function replacePassword(
  db: DB,
  id: string,
  previous: string,
  password: string,
) {
  const passwordHash = await encodePassword(password);
  await db.transaction(async (tx) => {
    const [saved] = await tx
      .update(users)
      .set({ passwordHash })
      .where(and(eq(users.id, id), eq(users.passwordHash, previous)))
      .returning({ id: users.id });
    if (!saved) throw new ApiError(400, "invalid_reset");
    await tx.delete(sessions).where(eq(sessions.userId, id));
  });
}
export async function createAdmin(db: DB, input: Registration) {
  const passwordHash = await encodePassword(input.password);
  const [row] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "admin",
    })
    .onConflictDoNothing()
    .returning();
  if (!row) throw new ApiError(409, "account_unavailable");
  return userSchema.parse(row);
}
// Staff are provisioned out of band. Customer verification is bound to the exact current email.
export const activeAccount = sql`(${users.role} = 'admin' OR EXISTS (SELECT 1 FROM ${verifiedEmails} WHERE ${verifiedEmails.userId} = ${users.id} AND ${verifiedEmails.email} = ${users.email}))`;
export async function authenticate(
  db: DB,
  { email, password }: Credentials,
  role: RoleName,
) {
  const [row] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), eq(users.role, role), activeAccount));
  const [salt, hash] = row?.passwordHash.split(":") ?? [
    "0".repeat(32),
    "0".repeat(128),
  ];
  const actual = await derive(password, salt);
  if (!timingSafeEqual(actual, Buffer.from(hash, "hex")) || !row)
    throw new ApiError(401, "invalid_credentials");
  return { user: userSchema.parse(row), version: row.passwordHash };
}
export async function throttle(
  db: DB,
  email: string,
  action: "register" | "login" | "admin-login" | "change" | "forgot",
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
  if (bucket.count > (action === "forgot" || action === "register" ? 3 : 8))
    throw new ApiError(429, "try_later");
}
export async function issue(
  db: DB,
  user: SessionUser,
  version: string,
  previous?: string,
) {
  const token = randomBytes(32).toString("hex");
  const { id: userId, role } = user;
  const expires = new Date(
    Date.now() + (role === "admin" ? 8 * 3600000 : 7 * 86400000),
  );
  await db.transaction(async (tx) => {
    {
      const [unchanged] = await tx
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            eq(users.id, userId),
            eq(users.role, role),
            activeAccount,
            eq(users.passwordHash, version),
          ),
        )
        .for("update");
      if (!unchanged) throw new ApiError(401, "invalid_credentials");
    }
    await tx.delete(sessions).where(lte(sessions.expires, new Date()));
    if (previous) await revoke(tx, previous, role);
    await tx
      .insert(sessions)
      .values({ digest: digest(role + ":" + token), userId, expires });
  });
  return { token, expires };
}
export async function revoke(db: DB, token: string, role: RoleName) {
  await db
    .delete(sessions)
    .where(eq(sessions.digest, digest(role + ":" + token)));
}
export async function identify(
  db: DB,
  token?: string,
  role: RoleName = "customer",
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
      and(
        eq(sessions.digest, digest(role + ":" + token)),
        gt(sessions.expires, new Date()),
        eq(users.role, role),
        activeAccount,
      ),
    );
  if (!row) throw new ApiError(401, "invalid_session");
  return row;
}
export async function authorize(
  db: DB,
  token?: string,
  permission?: Permission,
  role: RoleName = "customer",
) {
  const user = await identify(db, token, role);
  if (!user) throw new ApiError(401, "sign_in_required");
  const allowed: readonly Permission[] = permissions[user.role];
  if (permission && !allowed.includes(permission))
    throw new ApiError(403, "forbidden");
  return user;
}
