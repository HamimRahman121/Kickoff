import { sessionRequest } from "../api/admin-session-api";
import { signInSchema } from "@/contracts/auth/F0001-session/sign-in.types";
export async function adminSession(form?: FormData) {
  const parsed = form ? signInSchema.safeParse(Object.fromEntries(form)) : null;
  if (parsed && !parsed.success)
    throw Error("Enter your email and a password of at least 12 characters.");
  const res = await sessionRequest(parsed?.data);
  if (res.status === 429)
    throw Error("Too many attempts. Try again in 10 minutes.");
  if (res.status === 401) throw Error("Incorrect email or password.");
  if (!res.ok) throw Error("Session service unavailable. Please retry.");
  if (form && (await res.json()).user.role !== "admin")
    throw Error("This account has no admin access.");
}
