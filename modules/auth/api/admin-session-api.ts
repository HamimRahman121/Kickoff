import type { Credentials } from "@/contracts/auth/F0001-session/sign-in.types";
export function sessionRequest(input?: Credentials) {
  return fetch("/api/auth/v1/" + (input ? "sign-in" : "sign-out"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input ?? {}),
  });
}
