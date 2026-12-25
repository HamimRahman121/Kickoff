import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { users } from "@/shared/api/schema";
import { ApiError, type DB } from "@/shared/api/http";
import { mailEnabled } from "@/shared/api/mail";
import { sendRecovery } from "../api/recovery-api";
import { activeAccount, replacePassword } from "./auth-service";
export function recoveryEnabled() {
  return mailEnabled() && (process.env.AUTH_RESET_SECRET?.length ?? 0) >= 32;
}
// The current salted password hash binds the link to one credential version.
function signature(payload: string, version: string) {
  const secret = process.env.AUTH_RESET_SECRET;
  if (!secret || secret.length < 32)
    throw new ApiError(503, "recovery_unavailable");
  return createHmac("sha256", secret)
    .update("kickoff-reset:" + payload + ":" + version)
    .digest();
}
export async function deliverReset(db: DB, email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), activeAccount));
  if (!user) return;
  const payload = user.id + "." + (Date.now() + 15 * 60 * 1000);
  const url = new URL("/auth/reset-password", process.env.APP_ORIGIN);
  url.hash =
    payload + "." + signature(payload, user.passwordHash).toString("hex");
  await sendRecovery(email, url.href);
}
export async function resetPassword(db: DB, token: string, password: string) {
  const [id, expiry, mac] = token.split(".");
  const invalid = new ApiError(400, "invalid_reset");
  if (
    Number(expiry) <= Date.now() ||
    !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)
  )
    throw invalid;
  const [row] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, id), activeAccount));
  if (
    !row ||
    !timingSafeEqual(
      signature(id + "." + expiry, row.passwordHash),
      Buffer.from(mac, "hex"),
    )
  )
    throw invalid;
  await replacePassword(db, id, row.passwordHash, password);
}
