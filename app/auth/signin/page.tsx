import AdminSignIn from "@/modules/auth/components/(form)/AdminSignIn";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  return <AdminSignIn denied={(await searchParams).denied === "1"} />;
}
