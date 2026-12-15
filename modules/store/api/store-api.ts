import {
  receiptSchema,
  type Order,
} from "@/contracts/store/F0001-checkout/order.types";
import type { Item } from "../constants/catalog";
export async function loadCatalog(): Promise<Item[]> {
  const response = await fetch("/api/catalog", { cache: "no-store" });
  if (!response.ok) throw Error("Inventory offline");
  return response.json();
}
export async function submit(order: Order) {
  const uncertain =
    "We couldn’t confirm your order. Retry with the same bag and delivery details.";
  let response: Response;
  try {
    response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    });
  } catch {
    throw Error(uncertain);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401)
      throw Error("Your session expired. Sign in again before ordering.");
    if (response.status === 400)
      throw Error("Check your address and mobile number.");
    if (response.status === 409) {
      if (data?.error === "delivery_changed")
        throw Error("Delivery fees changed. Reload to check the new total.");
      if (data?.error === "order_already_used")
        throw Error(
          "This bag was already submitted. Check your previous order before ordering again.",
        );
      throw Error(
        "A price or stock level changed. Review your bag before retrying.",
      );
    }
    throw Error(uncertain);
  }
  const result = receiptSchema.safeParse(data);
  if (!result.success || result.data.id !== order.id) throw Error(uncertain);
  return result.data;
}
