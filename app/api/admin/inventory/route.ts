import { endpoint, json, body } from "@/shared/api/http";
import { tokenOf } from "@/modules/auth/handlers/session.handlers";
import { authorize } from "@/modules/auth/services/auth-service";
import { updateInventory } from "@/modules/admin/inventory/services/inventory-service";
export const PATCH = endpoint(async (req, db) => {
  await authorize(db, tokenOf(req, "admin"), "inventory:update", "admin");
  return json(await updateInventory(db, await body(req)));
});
