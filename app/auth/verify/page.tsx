import AuthPage, {
  type AuthParams,
} from "@/modules/auth/components/pages/AuthPage";
export const metadata = {
  title: "Verify email | Kickoff",
  robots: { index: false },
};
export default function Page({ searchParams }: { searchParams: AuthParams }) {
  return <AuthPage mode="verify-email" params={searchParams} />;
}
