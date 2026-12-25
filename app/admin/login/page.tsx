import AuthPage, {
  type AuthParams,
} from "@/modules/auth/components/pages/AuthPage";
export const metadata = {
  title: "Admin login | Kickoff",
  robots: { index: false },
};
export default function Page({ searchParams }: { searchParams: AuthParams }) {
  return <AuthPage mode="sign-in" admin params={searchParams} />;
}
