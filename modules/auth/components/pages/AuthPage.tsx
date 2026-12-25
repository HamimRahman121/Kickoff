import Image from "next/image";
import velocity from "@/modules/store/components/(catalog)/velocity.webp";
import AuthForm from "../(form)/AuthForm";
import { recoveryEnabled } from "../../services/recovery-service";
import type { Mode } from "../../services/session-service";
export type AuthParams = Promise<{
  verified?: string;
  denied?: string;
  bag?: string;
  changed?: string;
  expired?: string;
}>;
export default async function AuthPage({
  mode,
  params,
  admin = false,
}: {
  mode: Exclude<Mode, "change-password">;
  params?: AuthParams;
  admin?: boolean;
}) {
  const p = await params;
  const title =
    mode === "verify-email"
      ? "Finish signup"
      : mode === "sign-up"
        ? "Join Kickoff"
        : mode === "forgot-password"
          ? "Forgot password?"
          : mode === "reset-password"
            ? "Reset password"
            : admin
              ? "Admin sign in"
              : "Sign in";
  const recovery = recoveryEnabled();
  const notice =
    mode === "sign-up"
      ? "We’ll send a one-time email link. Choose your password after opening it."
      : mode === "verify-email"
        ? "Set your details to verify the address that received this link."
        : p?.verified === "1"
          ? "Email verified. Sign in to continue."
          : p?.denied === "1"
            ? "This area requires an administrator account."
            : p?.expired === "1"
              ? "Your session expired. Sign in again."
              : p?.changed === "1"
                ? "Password updated. Sign in with your new password."
                : p?.bag === "1"
                  ? "Your bag will be waiting after sign-in."
                  : "";
  return (
    <main className="grid md:grid-cols-2 min-h-dvh">
      <div className="relative hidden md:block bg-black">
        <Image
          src={velocity}
          alt=""
          fill
          loading="eager"
          unoptimized
          className="object-cover object-[72%_center]"
        />
      </div>
      <section className="max-w-md m-auto w-full px-7 py-10">
        <a className="brand w-fit" href="/">
          <i className="stripes" />
          KICKOFF
        </a>
        <h2 className="mt-10 mb-6">{title}</h2>
        {mode === "forgot-password" && !recovery ? (
          <p>
            Email recovery isn’t configured. Contact the store administrator.
          </p>
        ) : (
          <AuthForm
            mode={mode}
            admin={admin}
            recovery={recovery}
            notice={notice}
            bag={!admin && p?.bag === "1"}
          />
        )}
        <div className="flex justify-between mt-8 text-sm text-neutral-600">
          <a href="/">Return to store</a>
          {mode === "sign-in" && (
            <a href={admin ? "/auth/signin" : "/admin/login"}>
              {admin ? "Customer sign in" : "Admin sign in"}
            </a>
          )}
        </div>
      </section>
    </main>
  );
}
