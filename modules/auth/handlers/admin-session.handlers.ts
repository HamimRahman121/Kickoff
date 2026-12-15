import { adminSession } from "../services/admin-session-service";
export async function handleAdminSession(form?: FormData) {
  await adminSession(form);
  window.location.replace(form ? "/admin" : "/auth/signin");
}
