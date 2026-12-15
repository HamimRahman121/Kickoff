import { editVariant } from "../services/edit-service";
import type { Variant } from "../types/dashboard.component.types";
export function handleEdit({ sku, stock, price }: Variant, form: FormData) {
  return editVariant({
    sku,
    expected: { stock, price },
    price: Number(form.get("price")),
    stock: Number(form.get("stock")),
  });
}
