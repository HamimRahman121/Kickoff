import { ChevronRight, Pencil, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Purchase, Variant } from "../../types/dashboard.component.types";
import { money, delivery } from "@/modules/store/constants/delivery";
import { catalog } from "@/modules/store/constants/catalog";
import { Gear } from "@/components/Gear";
import { handleEdit } from "../../handlers/edit.handlers";
const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  year: "numeric",
});
function Detail({
  label,
  trigger,
  children,
}: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="recordButton"
        aria-label={label}
        onClick={() => ref.current?.showModal()}
      >
        {trigger}
      </button>
      <dialog ref={ref} aria-label={label}>
        <button
          className="dismiss"
          type="button"
          aria-label="Close"
          onClick={() => ref.current?.close()}
        >
          <X size={19} />
        </button>
        {children}
      </dialog>
    </>
  );
}
export function OrderTable({ rows }: { rows: Purchase[] }) {
  if (!rows.length) return <div className="empty">No orders to display</div>;
  return (
    <div className="scrollTable">
      <table>
        <thead>
          <tr>
            {[
              "Order",
              "Customer",
              "Placed · Dhaka",
              "Zone",
              "Units",
              "Order value",
              "",
            ].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ details: d, created, id, total }) => {
            const reference = "#" + id.slice(0, 8).toUpperCase();
            const zone = delivery[d.zone]?.label ?? "Unspecified";
            const units = d.lines.reduce((n, line) => n + line.quantity, 0);
            return (
              <tr key={id}>
                <td>
                  <Detail
                    label={"View " + reference}
                    trigger={
                      <>
                        {reference}
                        <ChevronRight size={14} />
                      </>
                    }
                  >
                    <h3>Order {reference}</h3>
                    <p className="break-all font-mono text-xs text-neutral-600 mt-2">
                      {id}
                    </p>
                    <p className="mt-5">
                      {format.format(new Date(created))} · Dhaka time
                    </p>
                    <div className="my-4 rounded-lg bg-neutral-100 p-4">
                      <b>{d.name}</b>
                      <br />
                      <a href={"tel:" + d.phone} className="underline">
                        {d.phone}
                      </a>
                      <p className="break-words whitespace-pre-line">
                        {d.address}
                      </p>
                      <p>
                        {d.district} · {zone}
                      </p>
                    </div>
                    {d.lines.map((l) => {
                      const item = catalog.find((p) => p.sku === l.sku);
                      return (
                        <div key={l.sku} className="detailLine">
                          <span>
                            {item ? item.name + " · " + item.size : l.sku} ×{" "}
                            {l.quantity}
                          </span>
                          <b>{money(l.quantity * l.price)}</b>
                        </div>
                      );
                    })}
                    <div className="detailLine">
                      Delivery <b>{money(d.deliveryFee ?? 0)}</b>
                    </div>
                    <div className="detailLine">
                      <b>Cash on delivery</b>
                      <b>{money(total)}</b>
                    </div>
                  </Detail>
                </td>
                <td>
                  <b>{d.name}</b>
                  <small>{d.phone}</small>
                </td>
                <td>{format.format(new Date(created))}</td>
                <td>{zone}</td>
                <td>{units}</td>
                <td>
                  <b>{money(total)}</b>
                </td>
                <td>
                  <span className="pill">COD</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
function Edit({ item }: { item: Variant }) {
  const router = useRouter();
  const [pending, busy] = useState(false);
  const [error, warn] = useState("");
  return (
    <Detail
      label={"Edit " + item.sku}
      trigger={
        <>
          <Pencil size={14} />
          Edit
        </>
      }
    >
      <h3>
        {item.name} · {item.size}
      </h3>
      <p className="text-neutral-500 my-3">Update variant {item.sku}</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          busy(true);
          warn("");
          try {
            await handleEdit(item, new FormData(form));
            form.closest("dialog")?.close();
            router.refresh();
          } catch (e) {
            warn(e instanceof Error ? e.message : "Update failed");
          } finally {
            busy(false);
          }
        }}
      >
        <fieldset disabled={pending} className="grid gap-4">
          <label>
            Price (৳)
            <input
              required
              type="number"
              min="1"
              max="1000000"
              name="price"
              defaultValue={item.price}
            />
          </label>
          <label>
            Units in stock
            <input
              required
              type="number"
              min="0"
              max="1000000"
              name="stock"
              defaultValue={item.stock}
            />
          </label>
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          <button className="action">
            {pending ? "Saving…" : "Save changes"}
          </button>
        </fieldset>
      </form>
    </Detail>
  );
}
export function InventoryTable({ rows }: { rows: Variant[] }) {
  if (!rows.length) return <div className="empty">No matching variants</div>;
  return (
    <div className="scrollTable">
      <table>
        <thead>
          <tr>
            {[
              "Product",
              "SKU",
              "Size",
              "Price",
              "Stock",
              "Availability",
              "",
            ].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.sku + ":" + p.price + ":" + p.stock}>
              <td>
                <div className="flex items-center gap-3">
                  {p.design !== undefined && p.name && (
                    <div className="w-10">
                      <Gear design={p.design} name={p.name} />
                    </div>
                  )}
                  <div>
                    <b>{p.name ?? p.sku}</b>
                    <small>{p.category}</small>
                  </div>
                </div>
              </td>
              <td>{p.sku}</td>
              <td>{p.size}</td>
              <td>{money(p.price)}</td>
              <td>
                <b>{p.stock}</b>
              </td>
              <td>
                <span
                  className={
                    "pill " +
                    (p.stock === 0 ? "out" : p.stock <= 5 ? "low" : "")
                  }
                >
                  {p.stock === 0
                    ? "Sold out"
                    : p.stock <= 5
                      ? "Low stock"
                      : "In stock"}
                </span>
              </td>
              <td>
                <Edit item={p} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
