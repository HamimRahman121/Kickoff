import { databaseConfigured } from "@/shared/api/database";
import StorePresenter from "@/modules/store/components/pages/StorePresenter";
export const dynamic = "force-dynamic";
export default function Page() {
  return <StorePresenter live={databaseConfigured()} />;
}
