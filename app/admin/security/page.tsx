import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCookie } from "@/modules/auth/constants/session";
import { authorize } from "@/modules/auth/services/auth-service";
import { database } from "@/shared/api/database";
import { ApiError } from "@/shared/api/http";
import AuthForm from "@/modules/auth/components/(form)/AuthForm";
export default async function Page() {
  const token = (await cookies()).get(adminCookie)?.value;
  try {
    await authorize(await database(), token, undefined, "admin");
  } catch (error) {
    if (error instanceof ApiError) redirect("/admin/login?expired=1");
    throw error;
  }
  return (
    <main className="max-w-md mx-auto p-6">
      <a href="/admin" className="underline">
        Back to dashboard
      </a>
      <h2 className="my-8">Admin security</h2>
      <AuthForm mode="change-password" admin />
    </main>
  );
}
