import type { dashboard } from "../services/dashboard-service";
export type DashboardData = Awaited<ReturnType<typeof dashboard>>;
export type Variant = DashboardData["products"][number];
export type Purchase = DashboardData["recent"][number];
