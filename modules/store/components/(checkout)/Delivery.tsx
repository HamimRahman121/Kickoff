import { Banknote, Truck } from "lucide-react";
import { zoneIds, delivery, money, type Zone } from "../../constants/delivery";
export function DeliveryZone({
  zone,
  onChange,
}: {
  zone: Zone;
  onChange: (zone: Zone) => void;
}) {
  return (
    <fieldset className="zones">
      <legend className="font-bold mb-2">
        <Truck className="inline mr-2" size={18} />
        Delivery zone
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {zoneIds.map((id) => (
          <label key={id} className={zone === id ? "selected" : ""}>
            <input
              type="radio"
              checked={zone === id}
              name="zone"
              value={id}
              onChange={() => onChange(id)}
            />
            {delivery[id].label}
            <strong className="block mt-1">{money(delivery[id].fee)}</strong>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function Totals({ subtotal, zone }: { subtotal: number; zone: Zone }) {
  const { label, fee } = delivery[zone];
  return (
    <div className="totals" aria-live="polite">
      <div>
        Subtotal <span>{money(subtotal)}</span>
      </div>
      <div>
        Delivery · {label}
        <span>{money(fee)}</span>
      </div>
      <div className="border-t border-neutral-200 pt-3 font-bold text-base">
        <span>
          <Banknote className="inline mr-2" size={19} />
          Cash on delivery
        </span>
        <span>{money(subtotal + fee)}</span>
      </div>
    </div>
  );
}
