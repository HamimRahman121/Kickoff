import type { NextRequest } from "next/server";
import { body, json, endpoint } from "@/shared/api/http";
import { permissions } from "@/shared/constants/permissions";
import { signInSchema } from "@/contracts/auth/F0001-session/sign-in.types";
import { signUpSchema } from "@/contracts/auth/F0001-session/sign-up.types";
import {
  createAccount,
  authenticate,
  issue,
  revoke,
  authorize,
  throttle,
} from "../services/auth-service";
const secure = process.env.NODE_ENV === "production";
import { sessionCookie as name } from "../constants/session";
const options = { httpOnly: true, secure, sameSite: "lax", path: "/" } as const;
export const tokenOf = (req: NextRequest) => req.cookies.get(name)?.value;
export const register = endpoint(async (req, db) => {
  const input = signUpSchema.parse(await body(req));
  await throttle(db, input.email, "register");
  return json({ user: await createAccount(db, input) }, 201);
});
export const login = endpoint(async (req, db) => {
  const input = signInSchema.parse(await body(req));
  await throttle(db, input.email, "login");
  const user = await authenticate(db, input);
  const { token, expires } = await issue(db, user.id, tokenOf(req));
  const res = json({ user, permissions: permissions[user.role] });
  res.cookies.set(name, token, { ...options, expires });
  return res;
});
export const session = endpoint(async (req, db) => {
  const user = await authorize(db, tokenOf(req));
  return json({ user, permissions: permissions[user.role] });
});
export const logout = endpoint(async (req, db) => {
  const token = tokenOf(req);
  if (token) await revoke(db, token);
  const res = json({ ok: true });
  res.cookies.set(name, "", { ...options, maxAge: 0 });
  return res;
});
