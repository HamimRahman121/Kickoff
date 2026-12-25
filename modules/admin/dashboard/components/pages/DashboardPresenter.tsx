"use client";
import {
  ArrowUpRight,
  LayoutDashboard,
  ShoppingBag,
  Boxes,
  LogOut,
  RefreshCw,
  PackageOpen,
  Wallet,
  Receipt,
  Search,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { DashboardData } from "../../types/dashboard.component.types";
import { money } from "@/modules/store/constants/delivery";
import { handleSignOut } from "@/modules/auth/handlers/auth.handlers";
import { OrderTable, InventoryTable } from "../(table)/Records";
const sections = [
  ["overview", "Overview", LayoutDashboard],
  ["orders", "Orders", ShoppingBag],
  ["inventory", "Inventory", Boxes],
] as const;
function Overview({ data }: { data: DashboardData }) {
  const { products, series, recent, options } = data;
  const value = series.reduce((n, d) => n + d.value, 0);
  const orders = series.reduce((n, d) => n + d.orders, 0);
  const stock = products.reduce((n, p) => n + p.stock, 0);
  const max = Math.max(1, ...series.map((d) => d.value));
  const low = products.filter((p) => p.stock <= 5).length;
  const categories = [...new Set(products.map((p) => p.category ?? "Other"))]
    .map((c) => ({
      name: c,
      n: products.reduce(
        (s, p) => s + ((p.category ?? "Other") === c ? p.stock : 0),
        0,
      ),
    }))
    .sort((a, b) => b.n - a.n);
  return (
    <>
      <div className="statGrid">
        {(
          [
            ["Order value", money(value), Wallet, "Includes delivery"],
            ["Orders", orders, ShoppingBag, "Cash on delivery"],
            [
              "Average order",
              orders ? money(Math.round(value / orders)) : "—",
              Receipt,
              "Per order",
            ],
            [
              "Stock on hand",
              stock,
              PackageOpen,
              products.length + " variants · Current",
            ],
          ] as const
        ).map(([label, n, Icon, hint]) => (
          <section className="box stat" key={label}>
            <div>
              {label}
              <Icon size={18} />
            </div>
            <strong>{n}</strong>
            <small>{hint}</small>
          </section>
        ))}
      </div>
      <div className="graphs">
        <section className="box chart">
          <div className="boxTitle">
            <h3>Daily order value</h3>
            <span>BDT · Dhaka time</span>
          </div>
          <div className="plot">
            {!value && (
              <span className="noSales">No orders in this period</span>
            )}
            {series.map((d, i) => {
              const info =
                d.date + " · " + money(d.value) + " · " + d.orders + " orders";
              return (
                <div
                  key={d.date}
                  className="column"
                  tabIndex={0}
                  aria-label={info}
                >
                  <div
                    className="bar"
                    style={{ height: (d.value / max) * 86 + "%" }}
                  />
                  <span>
                    {options.days === "7" || i % 5 === 0
                      ? d.date.slice(8) + "/" + d.date.slice(5, 7)
                      : ""}
                  </span>
                  <div className="tip">{info}</div>
                </div>
              );
            })}
          </div>
        </section>
        <section className="box">
          <div className="boxTitle">
            <h3>Inventory mix</h3>
            <span>Units</span>
          </div>
          <div className="mix">
            {categories.map((c) => (
              <div key={c.name}>
                <span>{c.name}</span>
                <div>
                  <div
                    style={{
                      width: (c.n / Math.max(1, categories[0].n)) * 100 + "%",
                    }}
                  />
                </div>
                <b>{c.n}</b>
              </div>
            ))}
          </div>
          <Link className="attention" href="/admin?view=inventory&stock=low">
            {low} variants at 5 units or fewer <ArrowRight size={15} />
          </Link>
        </section>
      </div>
      <section className="box">
        <div className="boxTitle">
          <h3>Latest orders</h3>
          <Link href="/admin?view=orders">
            All orders <ArrowRight size={15} />
          </Link>
        </div>
        <OrderTable rows={recent} />
      </section>
    </>
  );
}
export default function DashboardPresenter({ data }: { data: DashboardData }) {
  const { options: o, products, recent, user, pages, count } = data;
  const router = useRouter();
  const [loading, start] = useTransition();
  const [error, setError] = useState("");
  const orders = o.view === "orders";
  const rows = products.filter(
    (p) =>
      (o.stock === "all" || p.stock <= (o.stock === "out" ? 0 : 5)) &&
      [p.name, p.sku, p.category, p.size]
        .join(" ")
        .toLowerCase()
        .includes(o.q.toLowerCase()),
  );
  const pageLink = (page: number) =>
    "/admin?" +
    new URLSearchParams({
      view: "orders",
      zone: o.zone,
      q: o.q,
      page: String(page),
    });
  return (
    <div className="backoffice">
      <aside>
        <a href="/admin" className="brand">
          <i className="stripes" />
          KICKOFF
        </a>
        <div className="adminLinks">
          {sections.map(([key, title, Icon]) => (
            <Link
              key={key}
              aria-current={key === o.view ? "page" : undefined}
              href={"/admin?view=" + key}
            >
              <Icon size={18} />
              {title}
            </Link>
          ))}
        </div>
        <a href="/admin/security" className="adminProfile">
          My account
        </a>
        <div className="account">
          <a href="/">
            <ArrowUpRight size={17} />
            View store
          </a>
          <div>
            <b>{user.name}</b>
            <small>Administrator</small>
          </div>
          <button
            aria-label="Sign out"
            onClick={() =>
              handleSignOut(true).catch(() =>
                setError("Sign out failed. Retry."),
              )
            }
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main>
        {error && <p role="alert">{error}</p>}
        <div className="adminHeading">
          <div>
            <small>Store administration</small>
            <h1>{sections.find((s) => s[0] === o.view)?.[1]}</h1>
          </div>
          <div className="flex gap-2 items-center">
            {o.view === "overview" && (
              <select
                aria-label="Order period"
                value={o.days}
                onChange={(e) => router.push("/admin?days=" + e.target.value)}
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
              </select>
            )}
            <button
              aria-label="Refresh dashboard"
              disabled={loading}
              onClick={() => start(() => router.refresh())}
            >
              <RefreshCw className={loading ? "animate-spin" : ""} size={17} />
            </button>
          </div>
        </div>
        {o.view === "overview" ? (
          <Overview data={data} />
        ) : (
          <section className="box">
            <form key={JSON.stringify(o)} className="filters" action="/admin">
              <input type="hidden" name="view" value={o.view} />
              <label>
                <Search size={17} />
                <input
                  name="q"
                  aria-label="Search"
                  type="search"
                  maxLength={100}
                  defaultValue={o.q}
                  placeholder={
                    orders
                      ? "Customer, phone or order ID"
                      : "Product, size or SKU"
                  }
                />
              </label>
              {orders ? (
                <select
                  name="zone"
                  aria-label="Delivery zone"
                  defaultValue={o.zone}
                >
                  <option value="all">All zones</option>
                  <option value="dhaka">Dhaka city</option>
                  <option value="outside">Outside Dhaka city</option>
                </select>
              ) : (
                <select
                  name="stock"
                  aria-label="Stock level"
                  defaultValue={o.stock}
                >
                  <option value="all">All stock</option>
                  <option value="low">5 or fewer</option>
                  <option value="out">Sold out</option>
                </select>
              )}
              <button>Apply</button>
              <Link href={"/admin?view=" + o.view}>Reset</Link>
            </form>
            {orders ? (
              <OrderTable rows={recent} />
            ) : (
              <InventoryTable rows={rows} />
            )}
            <div className="results">
              <span>
                {orders ? count + " orders" : rows.length + " variants"}
              </span>
              {orders && pages > 1 && (
                <>
                  {o.page > 1 && (
                    <Link href={pageLink(o.page - 1)}>Previous</Link>
                  )}
                  {o.page} / {pages}
                  {o.page < pages && (
                    <Link href={pageLink(o.page + 1)}>Next</Link>
                  )}
                </>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
