import { randomBytes, createHash } from "node:crypto";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import { ApiError, type DB } from "@/shared/api/http";
import { mailEnabled } from "@/shared/api/mail";
import {
  pendingEmails,
  verifiedEmails,
  users,
  sessions,
} from "@/shared/api/schema";
import type { Verification } from "@/contracts/auth/F0001-session/verification.types";
import { sendVerification } from "../api/verification-api";
import { activeAccount, encodePassword } from "./auth-service";

const hash = (raw: string) => createHash("sha256").update(raw).digest("hex");
export const verificationEnabled = mailEnabled;
export async function startVerification(db: DB, email: string, bag: boolean) {
  if (!verificationEnabled())
    throw new ApiError(503, "verification_unavailable");
  const token = randomBytes(32).toString("hex");
  const digest = hash(token);
  const expires = new Date(Date.now() + 900000);
  await db.delete(pendingEmails).where(lte(pendingEmails.expires, new Date()));
  const [active] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, email), activeAccount));
  if (active) return;
  await db
    .insert(pendingEmails)
    .values({ email, digest, expires })
    .onConflictDoUpdate({
      target: pendingEmails.email,
      set: { digest, expires },
    });
  const url = new URL("/auth/verify", process.env.APP_ORIGIN);
  if (bag) url.searchParams.set("bag", "1");
  url.hash = token;
  try {
    await sendVerification(email, url.href);
  } catch {
    await db.delete(pendingEmails).where(eq(pendingEmails.digest, digest));
    throw new ApiError(503, "verification_unavailable");
  }
}
export async function completeVerification(
  db: DB,
  { token, name, password }: Verification,
) {
  const digest = hash(token);
  const invalid = new ApiError(400, "invalid_verification");
  const [pending] = await db
    .select({ email: pendingEmails.email })
    .from(pendingEmails)
    .where(
      and(
        eq(pendingEmails.digest, digest),
        gt(pendingEmails.expires, new Date()),
      ),
    );
  if (!pending) throw invalid;
  const passwordHash = await encodePassword(password);
  await db.transaction(async (tx) => {
    const [claim] = await tx
      .delete(pendingEmails)
      .where(
        and(
          eq(pendingEmails.digest, digest),
          gt(pendingEmails.expires, new Date()),
        ),
      )
      .returning();
    if (!claim) throw invalid;
    const { email } = claim;
    const [created] = await tx
      .insert(users)
      .values({ email, name, passwordHash, role: "customer" })
      .onConflictDoNothing()
      .returning({ id: users.id });
    let id = created?.id;
    if (!created) {
      // Upgrade a pre-verification customer in place so order ownership survives.
      const [legacy] = await tx
        .update(users)
        .set({ name, passwordHash })
        .where(
          and(
            eq(users.email, email),
            eq(users.role, "customer"),
            sql`NOT ${activeAccount}`,
          ),
        )
        .returning({ id: users.id });
      if (!legacy) throw invalid;
      id = legacy.id;
      await tx.delete(sessions).where(eq(sessions.userId, id));
    }
    await tx
      .insert(verifiedEmails)
      .values({ userId: id, email })
      .onConflictDoUpdate({
        target: verifiedEmails.userId,
        set: { email, verifiedAt: new Date() },
      });
  });
}
