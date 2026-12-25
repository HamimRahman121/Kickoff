export function sessionRequest(path: string, data: unknown, admin = false) {
  const endpoint = admin
    ? "/api/admin/auth/" +
      (path === "sign-in" ? "login" : path === "sign-out" ? "logout" : path)
    : "/api/auth/v1/" + path;
  return fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}
export function readSession() {
  return fetch("/api/auth/v1/session-info", { cache: "no-store" });
}
