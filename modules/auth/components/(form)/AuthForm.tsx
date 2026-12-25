"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, LogOut } from "lucide-react";
import { handleAuth, handleSignOut } from "../../handlers/auth.handlers";
import type { Mode } from "../../services/session-service";
const labels = {
  "sign-in": "Sign in",
  "sign-up": "Send verification link",
  "verify-email": "Verify email and finish",
  "change-password": "Change password",
  "reset-password": "Reset password",
  "forgot-password": "Send reset link",
};
function Password({
  name,
  label,
  fresh = false,
}: {
  name: string;
  label: string;
  fresh?: boolean;
}) {
  const [visible, show] = useState(false);
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <div className="relative">
        <input
          type={visible ? "text" : "password"}
          name={name}
          id={name}
          minLength={12}
          maxLength={128}
          required
          autoComplete={fresh ? "new-password" : "current-password"}
          style={{ paddingRight: 48 }}
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 px-3"
          aria-label={(visible ? "Hide " : "Show ") + label}
          onClick={() => show(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}
export default function AuthForm({
  mode,
  admin = false,
  bag = false,
  recovery = false,
  notice = "",
}: {
  mode: Mode;
  admin?: boolean;
  bag?: boolean;
  recovery?: boolean;
  notice?: string;
}) {
  const [pending, busy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [error, warn] = useState("");
  const [sent, done] = useState(false);
  const fresh = ["verify-email", "reset-password", "change-password"].includes(
    mode,
  );
  const suffix = bag ? "?bag=1" : "";
  if (sent && mode === "sign-up")
    return (
      <div className="grid gap-5">
        <p role="status">
          <b>Check your inbox.</b> If this address needs verification, a link
          will arrive shortly. Only the latest link works, and it expires in 15
          minutes.
        </p>
        <p className="text-sm">
          You’re still browsing as a guest. Already verified? Sign in with your
          password.
        </p>
        <a className="action" href={"/auth/signin" + suffix}>
          Go to sign in <ArrowRight size={18} />
        </a>
        <button
          className="underline text-sm"
          onClick={() => {
            done(false);
            busy(false);
          }}
        >
          Request another link
        </button>
      </div>
    );
  if (sent)
    return (
      <p role="status">
        If this email belongs to an account, you’ll receive a reset link valid
        for 15 minutes.{" "}
        <a className="underline" href="/auth/signin">
          Return to sign in
        </a>
      </p>
    );
  return (
    <form
      method="post"
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        busy(true);
        warn("");
        try {
          await handleAuth(mode, new FormData(e.currentTarget), admin, bag);
          if (mode === "forgot-password" || mode === "sign-up") done(true);
        } catch (err) {
          busy(false);
          warn(err instanceof Error ? err.message : "Try again.");
        }
      }}
    >
      <fieldset disabled={!ready || pending} className="grid gap-4 text-sm">
        {notice && (
          <p role="status" className="bg-neutral-100 rounded p-3">
            {notice}
          </p>
        )}
        {mode === "verify-email" && (
          <label>
            Full name
            <input
              name="name"
              autoComplete="name"
              minLength={2}
              maxLength={90}
              required
            />
          </label>
        )}
        {["sign-in", "sign-up", "forgot-password"].includes(mode) && (
          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="username"
              maxLength={254}
              required
            />
          </label>
        )}
        {mode === "change-password" && (
          <Password name="currentPassword" label="Current password" />
        )}
        {mode !== "forgot-password" && mode !== "sign-up" && (
          <Password
            name="password"
            label={fresh ? "New password" : "Password"}
            fresh={fresh}
          />
        )}
        {fresh && (
          <>
            <p className="-mt-3 text-neutral-600 text-xs">
              Use 12 to 128 characters.
            </p>
            <Password name="confirm" label="Confirm password" fresh />
          </>
        )}
        {mode === "change-password" && (
          <p>Changing your password signs you out on every device.</p>
        )}
        {recovery && mode === "sign-in" && (
          <a className="underline" href="/auth/forgot-password">
            Forgot password?
          </a>
        )}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <button className="action">
          {pending ? "Please wait…" : labels[mode]}
          <ArrowRight size={18} />
        </button>
        {mode === "sign-in" && !admin && (
          <a className="text-center underline" href={"/auth/signup" + suffix}>
            Create or verify a customer account
          </a>
        )}
        {mode === "verify-email" && (
          <a className="underline" href={"/auth/signup" + suffix}>
            Request a new verification link
          </a>
        )}
        {mode === "reset-password" && (
          <a className="underline" href="/auth/forgot-password">
            Request another link
          </a>
        )}
        {mode !== "sign-in" && mode !== "change-password" && (
          <a className="text-center underline" href={"/auth/signin" + suffix}>
            Back to sign in
          </a>
        )}
      </fieldset>
    </form>
  );
}
export function SignOut() {
  const [error, warn] = useState(false);
  return (
    <>
      <button
        className="flex items-center gap-2 text-sm font-bold"
        onClick={() => handleSignOut().catch(() => warn(true))}
      >
        <LogOut size={17} /> Sign out
      </button>
      {error && <span role="alert">Sign out failed. Please retry.</span>}
    </>
  );
}
