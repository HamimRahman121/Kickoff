import { loadCatalog, submit } from "../api/store-api";
import { orderSchema } from "@/contracts/store/F0001-checkout/order.types";
export const listProducts = () => loadCatalog();
export function placeOrder(input: unknown) {
  const result = orderSchema.safeParse(input);
  if (!result.success)
    throw Error("Check your contact details and delivery address.");
  return submit(result.data);
}
