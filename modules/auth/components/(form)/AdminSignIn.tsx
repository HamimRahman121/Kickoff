"use client";
import { useState } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { handleAdminSession } from "../../handlers/admin-session.handlers";
export default function AdminSignIn({ denied }: { denied: boolean }) {
  const [error, setError] = useState(
    denied ? "Sign in with an administrator account." : "",
  );
  const [pending, setPending] = useState(false);
  return (
    <main className="min-h-dvh bg-neutral-950 grid place-items-center p-5">
      <form
        className="bg-white w-full max-w-sm rounded-xl p-7"
        onSubmit={async (e) => {
          e.preventDefault();
          setPending(true);
          try {
            await handleAdminSession(new FormData(e.currentTarget));
          } catch (e) {
            setError(e instanceof Error ? e.message : "Sign in failed");
            setPending(false);
          }
        }}
      >
        <a href="/" className="brand inline-flex">
          <i className="stripes" />
          KICKOFF
        </a>
        <div className="flex items-center gap-2 mt-8 mb-5 text-xl font-bold">
          <LockKeyhole size={20} />
          Admin sign in
        </div>
        <fieldset disabled={pending} className="grid gap-4 text-sm">
          <label>
            Email
            <input name="email" autoComplete="username" type="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              autoComplete="current-password"
              type="password"
              required
            />
          </label>
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          <button className="action">
            {pending ? "Signing in…" : "Sign in"} <ArrowRight size={18} />
          </button>
          <a href="/" className="text-center underline">
            Return to store
          </a>
        </fieldset>
      </form>
    </main>
  );
}
