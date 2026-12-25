import AuthPage, {
  type AuthParams,
} from "@/modules/auth/components/pages/AuthPage";
export default function Page({ searchParams }: { searchParams: AuthParams }) {
  return <AuthPage mode="forgot-password" params={searchParams} />;
}
