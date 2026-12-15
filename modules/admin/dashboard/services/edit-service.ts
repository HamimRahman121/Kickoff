import { inventorySchema } from "@/contracts/admin/F0003-inventory/update-inventory.types";
import { patchStock } from "../api/dashboard-api";
export async function editVariant(input: unknown) {
  const result = inventorySchema.safeParse(input);
  if (!result.success)
    throw Error("Use whole numbers up to 1,000,000. Price must be positive.");
  const res = await patchStock(result.data);
  if (res.status === 409)
    throw Error(
      "Inventory changed. Close this window and refresh before editing.",
    );
  if (res.status === 401 || res.status === 403)
    throw Error("Admin access expired. Refresh to sign in.");
  if (!res.ok) throw Error("Could not save. Check your connection and retry.");
}
