import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { database } from "@/shared/api/database";
import { ApiError } from "@/shared/api/http";
import { adminCookie } from "@/modules/auth/constants/session";
import { dashboard } from "../../services/dashboard-service";
import DashboardPresenter from "./DashboardPresenter";
export default async function DashboardPageServer({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = (await cookies()).get(adminCookie)?.value;
  if (!token) redirect("/admin/login?expired=1");
  let data;
  try {
    data = await dashboard(await database(), token, await searchParams);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401)
      redirect("/admin/login?expired=1");
    if (e instanceof ApiError && e.status === 403)
      redirect("/admin/login?denied=1");
    throw e;
  }
  return <DashboardPresenter data={data} />;
}
