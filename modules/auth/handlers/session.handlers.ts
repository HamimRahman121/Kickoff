import { after, type NextRequest } from "next/server";
import { body, json, endpoint, ApiError } from "@/shared/api/http";
import { permissions, type RoleName } from "@/shared/constants/permissions";
import { signInSchema } from "@/contracts/auth/F0001-session/sign-in.types";
import { changeSchema } from "@/contracts/auth/F0001-session/password.types";
import {
  startSchema,
  verifySchema,
} from "@/contracts/auth/F0001-session/verification.types";
import {
  authenticate,
  issue,
  revoke,
  authorize,
  throttle,
  replacePassword,
} from "../services/auth-service";
import {
  startVerification,
  completeVerification,
  verificationEnabled,
} from "../services/verification-service";
import { sessionCookie, adminCookie } from "../constants/session";

const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;
export const tokenOf = (req: NextRequest, role: RoleName = "customer") =>
  req.cookies.get(role === "admin" ? adminCookie : sessionCookie)?.value;
export const register = endpoint(async (req, db) => {
  const { email } = startSchema.parse(await body(req));
  if (!verificationEnabled())
    throw new ApiError(503, "verification_unavailable");
  await throttle(db, email, "register");
  const bag = req.nextUrl.searchParams.get("bag") === "1";
  // The same response and timing apply to new, verified and staff addresses.
  after(async () => {
    try {
      await startVerification(db, email, bag);
    } catch {
      console.error("Kickoff email verification delivery failed");
    }
  });
  return json({ ok: true }, 202);
});
export const verify = endpoint(async (req, db) => {
  await completeVerification(db, verifySchema.parse(await body(req)));
  return json({ ok: true });
});
function sessionHandlers(role: RoleName) {
  const name = role === "admin" ? adminCookie : sessionCookie;
  function clear(status = 200) {
    const res = json(
      status === 200 ? { ok: true } : { error: "invalid_session" },
      status,
    );
    res.cookies.set(name, "", { ...options, maxAge: 0 });
    return res;
  }
  return {
    login: endpoint(async (req, db) => {
      const input = signInSchema.parse(await body(req));
      await throttle(
        db,
        input.email,
        role === "admin" ? "admin-login" : "login",
      );
      const { user, version } = await authenticate(db, input, role);
      const { token, expires } = await issue(
        db,
        user,
        version,
        tokenOf(req, role),
      );
      const res = json({ user, permissions: permissions[role] });
      res.cookies.set(name, token, { ...options, expires });
      return res;
    }),
    session: endpoint(async (req, db) => {
      try {
        const user = await authorize(db, tokenOf(req, role), undefined, role);
        return json({ user, permissions: permissions[role] });
      } catch (e) {
        if (!(e instanceof ApiError) || e.status !== 401 || !tokenOf(req, role))
          throw e;
        return clear(401);
      }
    }),
    logout: endpoint(async (req, db) => {
      const token = tokenOf(req, role);
      if (token) await revoke(db, token, role);
      return clear();
    }),
    changePassword: endpoint(async (req, db) => {
      const user = await authorize(db, tokenOf(req, role), undefined, role);
      const data = changeSchema.parse(await body(req));
      await throttle(db, user.email, "change");
      const { version } = await authenticate(
        db,
        { email: user.email, password: data.currentPassword },
        role,
      );
      await replacePassword(db, user.id, version, data.password);
      return clear();
    }),
  };
}
export const { login, session, logout, changePassword } =
  sessionHandlers("customer");
export const adminAuth = sessionHandlers("admin");
