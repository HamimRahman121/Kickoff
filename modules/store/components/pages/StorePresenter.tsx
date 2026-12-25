"use client";
import { useSessionQuery } from "@/modules/auth/hooks/useSessionQuery";
import { useEffect, useState, useRef } from "react";
import {
  Trash2,
  CircleCheck,
  ArrowLeft,
  ArrowUpRight,
  Heart,
  ShoppingBag,
  Search,
  Plus,
  Minus,
  X,
  ArrowRight,
} from "lucide-react";
import { AppHeader, categories } from "@/components/AppHeader";
import { Campaign } from "../(catalog)/Campaign";
import { useWishlist } from "../../hooks/useWishlist";
import { Gear } from "@/components/Gear";
import { useCart } from "@/context/cart-context";
import { useCatalog } from "../../hooks/useCatalog";
import { catalog } from "../../constants/catalog";
import { handleOrder } from "../../handlers/order.handlers";
import { DeliveryZone, Totals } from "../(checkout)/Delivery";
import { delivery, money, type Zone } from "../../constants/delivery";
import {
  shippingSchema,
  type Receipt,
} from "@/contracts/store/F0001-checkout/order.types";
const emptyDraft = { name: "", phone: "", district: "", address: "" };
export default function StorePresenter({ live }: { live: boolean }) {
  const query = useCatalog(live);
  const { data: user } = useSessionQuery(live);
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("bag") === "1") {
      modal.current?.showModal();
      url.searchParams.delete("bag");
      history.replaceState(history.state, "", url);
    }
  }, []);
  const items = query.data ?? catalog;
  const { bag, change } = useCart();
  const [filter, select] = useState("Featured gear");
  const [search, type] = useState("");
  const [panel, show] = useState("bag");
  const [sku, pick] = useState("");
  const [pending, busy] = useState(false);
  const [error, warn] = useState("");
  const [receipt, confirm] = useState<Receipt | null>(null);
  const [zone, setZone] = useState<Zone>("dhaka");
  const [draft, setDraft] = useState(emptyDraft);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const submitting = useRef(false);
  function field(name: keyof typeof emptyDraft) {
    return {
      name,
      value: draft[name],
      required: true,
      "aria-invalid": !!issues[name],
      "aria-describedby": name + "-error",
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => {
        setDraft({ ...draft, [name]: e.target.value });
        setIssues({ ...issues, [name]: "" });
      },
    };
  }
  function fieldError(name: string) {
    return (
      <small className="block text-red-700" id={name + "-error"}>
        {issues[name]}
      </small>
    );
  }
  function chooseZone(value: Zone) {
    setZone(value);
    setIssues({});
  }
  const modal = useRef<HTMLDialogElement>(null);
  function open(name: string) {
    show(name);
    warn("");
    modal.current?.showModal();
    modal.current?.scrollTo(0, 0);
  }
  const chosen =
    items.find((p) => p.sku === sku) ?? catalog.find((p) => p.sku === sku);
  const lines = Object.entries(bag.items).flatMap(([key, quantity]) => {
    const product =
      items.find((p) => p.sku === key) ?? catalog.find((p) => p.sku === key);
    return product
      ? [
          {
            ...product,
            stock: items.find((i) => i.sku === key)?.stock ?? 0,
            quantity,
          },
        ]
      : [];
  });
  const subtotal = lines.reduce((sum, p) => sum + p.price * p.quantity, 0);
  const unavailable = lines.some(
    (p) => p.stock < p.quantity || !items.some((i) => i.sku === p.sku),
  );
  const { saved, toggle } = useWishlist();
  const [offset, rotate] = useState(0);
  const [sort, sortBy] = useState("");
  const featured = filter === "Featured gear";
  const unique = items.filter(
    (p, i) => items.findIndex((q) => q.design === p.design) === i,
  );
  const matched = unique.filter((p) =>
    (p.name + " " + p.category)
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  );
  const visible = featured
    ? [...unique.slice(offset), ...unique.slice(0, offset)].slice(0, 4)
    : unique
        .filter(
          (p) =>
            filter === "All gear" ||
            p.category === filter ||
            (filter === "Saved items" && saved.includes(p.design)),
        )
        .sort((a, b) =>
          sort === "low"
            ? a.price - b.price
            : sort === "high"
              ? b.price - a.price
              : 0,
        );
  function browse(c: string) {
    modal.current?.close();
    select(c);
    sortBy("");
    requestAnimationFrame(() =>
      document.getElementById("shop")?.scrollIntoView(),
    );
  }
  function preview(id: number) {
    const item =
      items.find((i) => i.design === id && i.stock > 0) ??
      items.find((i) => i.design === id);
    if (item) {
      pick(item.sku);
      open("item");
    } else browse("Turf boots");
  }
  return (
    <>
      <AppHeader
        signedIn={!!user}
        count={lines.reduce((n, p) => n + p.quantity, 0)}
        saved={saved.length}
        filter={filter}
        browse={browse}
        open={open}
      />
      <main>
        <Campaign
          shop={() => browse("Turf boots")}
          preview={() => preview(1)}
        />
        <section className="wrap shop" id="shop">
          <div className="sectionTitle">
            <h2>{filter}</h2>
            {featured ? (
              <div className="flex items-center gap-2">
                <button className="view" onClick={() => browse("All gear")}>
                  View all <ArrowUpRight size={17} />
                </button>
                {unique.length > 4 && (
                  <>
                    <button
                      className="circle"
                      aria-label="Previous products"
                      onClick={() =>
                        rotate((offset + unique.length - 1) % unique.length)
                      }
                    >
                      <ArrowLeft size={19} />
                    </button>
                    <button
                      className="circle"
                      aria-label="Next products"
                      onClick={() => rotate((offset + 1) % unique.length)}
                    >
                      <ArrowRight size={19} />
                    </button>
                  </>
                )}
              </div>
            ) : (
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => sortBy(e.target.value)}
              >
                <option value="">Sort by</option>
                <option value="low">Price: low first</option>
                <option value="high">Price: high first</option>
              </select>
            )}
          </div>
          {!featured && (
            <div className="flex flex-wrap gap-2 mb-5">
              {categories.map((c) => (
                <button
                  className="chip"
                  key={c}
                  aria-pressed={c === filter}
                  onClick={() => browse(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          <div
            className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 sm:gap-x-5 gap-y-9"
            aria-live="polite"
          >
            {visible.map((p) => (
              <article className="relative" key={p.design}>
                <button
                  className="group text-left block w-full"
                  onClick={() => preview(p.design)}
                >
                  <div className="tile">
                    <Gear {...p} />
                    <span className="quick">
                      <Plus size={19} />
                    </span>
                  </div>
                  <div className="mt-3 font-bold sm:text-lg">{p.name}</div>
                  <div className="text-sm text-neutral-500 mb-1">
                    {p.category}
                  </div>
                  <b>
                    {items.some((i) => i.design === p.design && i.stock)
                      ? money(p.price)
                      : "Sold out"}
                  </b>
                </button>
                <button
                  className="wish"
                  aria-label={"Save " + p.name}
                  aria-pressed={saved.includes(p.design)}
                  onClick={() => toggle(p.design)}
                >
                  <Heart
                    size={19}
                    fill={saved.includes(p.design) ? "currentColor" : "none"}
                  />
                </button>
              </article>
            ))}
          </div>
          {!visible.length && (
            <p className="py-12 text-center">
              {filter === "Saved items"
                ? "Tap the heart on a product to save it here."
                : "No products available."}
            </p>
          )}
          {featured && (
            <div className="mt-9 text-center">
              <button
                className="action darkButton"
                onClick={() => browse("All gear")}
              >
                Shop all gear <ArrowRight size={18} />
              </button>
            </div>
          )}
        </section>
      </main>
      <footer>
        <div className="wrap flex flex-wrap items-center gap-6 justify-between">
          <a href="#" className="brand">
            <i className="stripes" />
            KICKOFF
          </a>
          <p>
            {!live
              ? "Catalog preview · Checkout offline"
              : query.isError
                ? "Inventory offline"
                : "Bangladesh · Cash on delivery"}
          </p>
          <button
            onClick={() => open("bag")}
            className="flex items-center gap-2"
          >
            Your bag <ShoppingBag size={18} />
          </button>
        </div>
      </footer>
      <dialog
        aria-label={panel}
        ref={modal}
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        <button
          className="absolute right-4 top-4 z-10 rounded-full p-2 bg-white"
          aria-label="Close"
          disabled={pending}
          onClick={() => modal.current?.close()}
        >
          <X />
        </button>
        {panel === "menu" && (
          <>
            <h2>Shop</h2>
            {categories.map((c) => (
              <button className="menuItem" key={c} onClick={() => browse(c)}>
                {c}
                <ArrowRight size={18} />
              </button>
            ))}
          </>
        )}
        {panel === "search" && (
          <>
            <h2>Search</h2>
            <label className="flex items-center gap-2 border-b mt-5 py-3 mb-3">
              <Search size={20} />
              <input
                autoFocus
                className="grow min-w-0"
                aria-label="Search gear"
                placeholder="Search products or categories"
                type="search"
                value={search}
                onChange={(e) => type(e.target.value)}
              />
            </label>
            {matched.map((p) => (
              <button
                key={p.design}
                className="menuItem"
                onClick={() => preview(p.design)}
              >
                <span className="w-14">
                  <Gear {...p} />
                </span>
                <span className="grow text-left">{p.name}</span>
                {money(p.price)}
              </button>
            ))}
            {!matched.length && <p>No matches. Try “boots” or “jerseys”.</p>}
          </>
        )}
        {panel === "item" && chosen && (
          <>
            <div className="tile">
              <Gear {...chosen} />
            </div>
            <p className="mt-5">{chosen.category}</p>
            <h2>{chosen.name}</h2>
            <b>{money(chosen.price)}</b>
            <p className="mt-5">
              Size {chosen.category === "Turf boots" ? "(EU)" : ""}
            </p>
            <div className="flex flex-wrap gap-2 my-3">
              {items
                .filter((p) => p.design === chosen.design)
                .map((p) => (
                  <button
                    key={p.sku}
                    className="chip"
                    disabled={!p.stock}
                    aria-pressed={p.sku === sku}
                    onClick={() => pick(p.sku)}
                  >
                    {p.size}
                  </button>
                ))}
            </div>
            <button
              className="action w-full"
              disabled={
                !bag.id || (bag.items[sku] ?? 0) >= Math.min(10, chosen.stock)
              }
              onClick={() => {
                change(sku, (bag.items[sku] ?? 0) + 1);
                open("bag");
              }}
            >
              {!chosen.stock
                ? "Sold out"
                : (bag.items[sku] ?? 0) >= Math.min(10, chosen.stock)
                  ? "Bag limit reached"
                  : "Add to bag"}{" "}
              <Plus />
            </button>
          </>
        )}
        {panel === "bag" && (
          <>
            <h2>YOUR BAG</h2>
            {live && (
              <p className="my-3 text-sm">
                {user ? (
                  <a className="underline break-all" href="/account">
                    Signed in as {user.name}
                  </a>
                ) : (
                  <>
                    <a
                      className="underline font-bold"
                      href="/auth/signin?bag=1"
                    >
                      Sign in
                    </a>{" "}
                    to save this order, or continue as a guest.
                  </>
                )}
              </p>
            )}
            {!lines.length && <p className="my-6">Your bag is empty.</p>}
            {lines.map((p) => (
              <div
                className="flex items-center gap-3 py-4 border-b border-neutral-200"
                key={p.sku}
              >
                <div className="w-16">
                  <Gear {...p} />
                </div>
                <div className="grow">
                  <b>{p.name}</b> · {p.size}
                  {p.quantity > p.stock && (
                    <p className="text-red-700 text-sm">
                      {p.stock ? "Only " + p.stock + " left" : "Sold out"}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-2">
                    <button
                      className="p-2"
                      disabled={p.quantity === 1}
                      aria-label={"Decrease " + p.name}
                      onClick={() => change(p.sku, p.quantity - 1)}
                    >
                      <Minus size={18} />
                    </button>
                    {p.quantity}
                    <button
                      className="p-2"
                      aria-label={"Increase " + p.name}
                      disabled={p.quantity >= Math.min(10, p.stock)}
                      onClick={() => change(p.sku, p.quantity + 1)}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
                <div className="text-right font-bold">
                  {money(p.price * p.quantity)}
                  <button
                    className="block ml-auto p-2 mt-2 text-neutral-600"
                    aria-label={"Remove " + p.name + " " + p.size}
                    onClick={() => change(p.sku, 0)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
            {!!lines.length && (
              <>
                <DeliveryZone zone={zone} onChange={chooseZone} />
                <Totals subtotal={subtotal} zone={zone} />
                {query.isError && (
                  <button
                    className="underline mb-3"
                    onClick={() => query.refetch()}
                  >
                    Retry inventory check
                  </button>
                )}
                <button
                  className="action w-full"
                  disabled={
                    !query.data ||
                    query.isError ||
                    unavailable ||
                    query.isFetching
                  }
                  onClick={() => {
                    if (user && !draft.name)
                      setDraft({ ...draft, name: user.name });
                    open("checkout");
                  }}
                >
                  {!live
                    ? "Preview · Checkout offline"
                    : query.isError
                      ? "Inventory offline"
                      : unavailable
                        ? "Check unavailable items"
                        : query.isFetching
                          ? "Checking stock…"
                          : "Checkout"}
                  <ArrowRight />
                </button>
              </>
            )}
            <button
              className="mt-5 underline"
              onClick={() => modal.current?.close()}
            >
              Continue shopping
            </button>
          </>
        )}
        {panel === "checkout" && (
          <form
            noValidate
            className="shipping"
            onSubmit={async (e) => {
              e.preventDefault();
              if (submitting.current) return;
              const data = new FormData(e.currentTarget);
              const parsed = shippingSchema.safeParse(Object.fromEntries(data));
              if (!parsed.success) {
                const errors: Record<string, string> = {};
                for (const issue of parsed.error.issues)
                  errors[String(issue.path[0])] = issue.message;
                setIssues(errors);
                e.currentTarget
                  .querySelector<HTMLElement>(
                    '[name="' + Object.keys(errors)[0] + '"]',
                  )
                  ?.focus();
                return;
              }
              submitting.current = true;
              busy(true);
              warn("");
              try {
                const result = await handleOrder(
                  data,
                  bag.id,
                  lines.map(({ sku, quantity, price }) => ({
                    sku,
                    quantity,
                    price,
                  })),
                  zone,
                );
                confirm(result);
                setDraft(emptyDraft);
                setIssues({});
                change();
                open("done");
              } catch (err) {
                warn(err instanceof Error ? err.message : "Please retry.");
              } finally {
                submitting.current = false;
                busy(false);
                void query.refetch();
              }
            }}
          >
            <h2>CHECKOUT</h2>
            <fieldset disabled={pending}>
              <DeliveryZone zone={zone} onChange={chooseZone} />
              <div className="grid gap-3">
                <label>
                  Full name
                  <input
                    {...field("name")}
                    autoComplete="name"
                    maxLength={90}
                  />
                  {fieldError("name")}
                </label>
                <label>
                  Mobile number
                  <input
                    {...field("phone")}
                    type="tel"
                    autoComplete="tel"
                    placeholder="01712 345678 or +880…"
                    maxLength={36}
                  />
                  {fieldError("phone")}
                </label>
                {zone === "outside" ? (
                  <label>
                    District
                    <input
                      {...field("district")}
                      autoComplete="address-level1"
                      placeholder="e.g. Sylhet"
                      maxLength={60}
                    />
                    {fieldError("district")}
                  </label>
                ) : (
                  <input type="hidden" name="district" value="Dhaka" />
                )}
                <label>
                  Delivery address
                  <textarea
                    {...field("address")}
                    autoComplete="street-address"
                    rows={2}
                    maxLength={400}
                    placeholder="House, road or village, area and thana"
                  />
                  {fieldError("address")}
                </label>
              </div>
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer font-bold">
                  Order items ({lines.reduce((sum, p) => sum + p.quantity, 0)})
                </summary>
                {lines.map((p) => (
                  <div className="flex justify-between mt-2" key={p.sku}>
                    <span>
                      {p.name} · {p.size} × {p.quantity}
                    </span>
                    {money(p.price * p.quantity)}
                  </div>
                ))}
              </details>
              <Totals subtotal={subtotal} zone={zone} />
              {(error || unavailable || query.isError) && (
                <p className="text-red-700 text-sm mb-3" role="alert">
                  {error ||
                    (query.isError
                      ? "Inventory unavailable. Return to your bag to retry."
                      : "Check stock in your bag.")}
                </p>
              )}
              <button
                className="action w-full"
                disabled={unavailable || query.isError || query.isFetching}
              >
                {pending
                  ? "Placing order…"
                  : "Place order · " + money(subtotal + delivery[zone].fee)}
                <ArrowRight size={18} />
              </button>
              <button
                className="w-full mt-4 text-sm underline"
                type="button"
                onClick={() => open("bag")}
              >
                Back to bag
              </button>
            </fieldset>
          </form>
        )}
        {panel === "done" && receipt && (
          <div role="status">
            <CircleCheck size={44} className="mb-5 text-green-700" />
            <h2>Order received</h2>
            {user && (
              <a className="underline inline-block mt-4" href="/account">
                View my orders
              </a>
            )}
            <p className="mt-4">
              Pay <b>{money(receipt.total)}</b> when your order arrives.
            </p>
            <p className="text-sm mt-2">
              {delivery[receipt.zone].label} · Includes{" "}
              {money(receipt.deliveryFee)} delivery
            </p>
            <div className="bg-neutral-100 rounded-lg p-4 my-5 text-sm">
              Save your order reference
              <p className="font-mono break-all mt-1 select-all">
                {receipt.id}
              </p>
            </div>
            <button
              className="action w-full"
              onClick={() => {
                modal.current?.close();
                browse("All gear");
              }}
            >
              Continue shopping <ArrowRight size={18} />
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
