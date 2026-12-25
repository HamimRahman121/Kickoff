import { readSession, sessionRequest } from "../api/auth-api";
import { userSchema } from "@/contracts/auth/F0001-session/session-info.types";
import { signInSchema } from "@/contracts/auth/F0001-session/sign-in.types";
import {
  startSchema,
  verifySchema,
} from "@/contracts/auth/F0001-session/verification.types";
import {
  changeSchema,
  forgotSchema,
  resetSchema,
} from "@/contracts/auth/F0001-session/password.types";
const schemas = {
  "sign-in": signInSchema,
  "sign-up": startSchema,
  "verify-email": verifySchema,
  "forgot-password": forgotSchema,
  "reset-password": resetSchema,
  "change-password": changeSchema,
};
export type Mode = keyof typeof schemas;
export async function currentUser() {
  const res = await readSession();
  if (res.status === 401) return null;
  if (!res.ok) throw Error("Account service unavailable.");
  return userSchema.parse((await res.json()).user);
}
export async function submitAuth(
  mode: Mode | "sign-out",
  form?: FormData,
  admin = false,
  bag = false,
) {
  let data: unknown = {};
  if (mode !== "sign-out") {
    const fields = Object.fromEntries(form!);
    if ("confirm" in fields && fields.confirm !== fields.password)
      throw Error("The passwords do not match.");
    delete fields.confirm;
    if (mode === "reset-password" || mode === "verify-email")
      fields.token = window.location.hash.slice(1);
    const parsed = schemas[mode].safeParse(fields);
    if (mode === "verify-email" && !parsed.success)
      throw Error(
        "Open the full verification link and enter your name and a password of at least 12 characters.",
      );
    if (!parsed.success)
      throw Error(
        mode === "reset-password"
          ? "Invalid link or password. Check the reset link and use at least 12 characters."
          : mode === "change-password"
            ? "Choose a different password with at least 12 characters."
            : "Check the information you entered.",
      );
    data = parsed.data;
  }
  const res = await sessionRequest(
    mode + (bag && mode === "sign-up" ? "?bag=1" : ""),
    data,
    admin,
  );
  const response = await res.json().catch(() => null);
  if (!res.ok) {
    if (response?.error === "verification_unavailable")
      throw Error("Email verification is unavailable. Please try again later.");
    if (response?.error === "invalid_verification")
      throw Error(
        "This verification link has expired or was already used. Request a new link.",
      );
    if (res.status === 429)
      throw Error("Too many attempts. Try again in 10 minutes.");
    if (res.status === 401)
      throw Error(
        mode === "change-password"
          ? "Check your current password or sign in again."
          : "Incorrect email or password.",
      );
    if (res.status === 403) throw Error("Administrator access required.");
    if (res.status === 409)
      throw Error("This email is unavailable. Try signing in.");
    if (response?.error === "invalid_reset")
      throw Error("This link is invalid or expired. Request another link.");
    throw Error("Account service unavailable. Try again later.");
  }
  return mode === "sign-in" ? userSchema.parse(response.user) : null;
}
