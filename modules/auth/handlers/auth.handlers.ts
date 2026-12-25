import { submitAuth, type Mode } from "../services/session-service";
export async function handleAuth(
  mode: Mode,
  form: FormData,
  admin = false,
  bag = false,
) {
  await submitAuth(mode, form, admin, bag);
  if (mode === "forgot-password" || mode === "sign-up") return;
  if (mode === "verify-email")
    return window.location.replace(
      "/auth/signin?verified=1" + (bag ? "&bag=1" : ""),
    );
  if (mode !== "sign-in")
    return window.location.replace(
      (admin ? "/admin/login" : "/auth/signin") + "?changed=1",
    );
  window.location.replace(admin ? "/admin" : bag ? "/?bag=1" : "/account");
}
export async function handleSignOut(admin = false) {
  await submitAuth("sign-out", undefined, admin);
  window.location.replace(admin ? "/admin/login" : "/auth/signin");
}
