import { after } from "next/server";
import { ApiError, body, json, endpoint } from "@/shared/api/http";
import {
  forgotSchema,
  resetSchema,
} from "@/contracts/auth/F0001-session/password.types";
import { throttle } from "../services/auth-service";
import {
  recoveryEnabled,
  deliverReset,
  resetPassword,
} from "../services/recovery-service";
export const forgot = endpoint(async (req, db) => {
  if (!recoveryEnabled()) throw new ApiError(503, "recovery_unavailable");
  const { email } = forgotSchema.parse(await body(req));
  await throttle(db, email, "forgot");
  after(async () => {
    try {
      await deliverReset(db, email);
    } catch {
      console.error("Password recovery delivery failed");
    }
  });
  return json({ ok: true }, 202);
});
export const reset = endpoint(async (req, db) => {
  const { token, password } = resetSchema.parse(await body(req));
  await resetPassword(db, token, password);
  return json({ ok: true });
});
