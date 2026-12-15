import { placeOrder } from "../services/store-service";
import { delivery, type Zone } from "../constants/delivery";
export function handleOrder(
  data: FormData,
  id: string,
  lines: { sku: string; quantity: number; price: number }[],
  zone: Zone,
) {
  return placeOrder({
    ...Object.fromEntries(data),
    id,
    lines,
    zone,
    deliveryFee: delivery[zone].fee,
    payment: "cod",
  });
}
