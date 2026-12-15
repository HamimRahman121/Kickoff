import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { database } from "@/shared/api/database";
import { ApiError } from "@/shared/api/http";
import { sessionCookie } from "@/modules/auth/constants/session";
import { dashboard } from "../../services/dashboard-service";
import DashboardPresenter from "./DashboardPresenter";
export default async function DashboardPageServer({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect("/auth/signin");
  let data;
  try {
    data = await dashboard(await database(), token, await searchParams);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect("/auth/signin");
    if (e instanceof ApiError && e.status === 403)
      redirect("/auth/signin?denied=1");
    throw e;
  }
  return <DashboardPresenter data={data} />;
}
