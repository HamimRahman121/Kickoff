import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LockKeyhole, Package, ArrowLeft } from "lucide-react";
import { sessionCookie } from "../../constants/session";
import { accountData } from "../../services/account-service";
import { database } from "@/shared/api/database";
import { ApiError } from "@/shared/api/http";
import { catalog } from "@/modules/store/constants/catalog";
import { money } from "@/modules/store/constants/delivery";
import AuthForm, { SignOut } from "../(form)/AuthForm";
export default async function AccountPageServer({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect("/auth/signin");
  const n = Number((await searchParams).page);
  const page = Number.isInteger(n) && n > 0 && n <= 100000 ? n : 1;
  let data;
  try {
    data = await accountData(await database(), token, page);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401)
      redirect("/auth/signin?expired=1");
    throw err;
  }
  const { user, orders, more } = data;
  return (
    <main className="min-h-dvh bg-neutral-100 pb-16">
      <div className="bg-neutral-950 text-white">
        <div className="wrap flex justify-between items-center py-6">
          <a className="brand" href="/">
            <i className="stripes text-lime-400" />
            KICKOFF
          </a>
          <SignOut />
        </div>
      </div>
      <div className="wrap py-8">
        <a href="/" className="inline-flex items-center gap-2 text-sm">
          <ArrowLeft size={16} />
          Continue shopping
        </a>
        <div className="grid items-start gap-5 mt-6 md:grid-cols-[minmax(270px,1fr)_2fr]">
          <div className="bg-white p-6 rounded-xl min-w-0">
            <p className="uppercase tracking-widest text-xs">Customer</p>
            <h2 className="break-words my-3">{user.name}</h2>
            <p className="text-neutral-600 break-all text-sm">{user.email}</p>
            <details className="border-t border-neutral-200 mt-5">
              <summary className="flex gap-2 items-center cursor-pointer py-4 font-bold">
                <LockKeyhole size={16} />
                Change password
              </summary>
              <AuthForm mode="change-password" />
            </details>
          </div>
          <section className="bg-white p-6 rounded-xl min-w-0">
            <h2>My orders</h2>
            {!orders.length && (
              <p className="py-6">
                No orders here yet. Orders placed while signed in will appear
                here.
              </p>
            )}
            {orders.map(({ id, created, details, total }) => (
              <details key={id} className="border-b border-neutral-200 text-sm">
                <summary className="flex justify-between gap-3 py-5 cursor-pointer items-center">
                  <Package size={19} />
                  <div className="grow">
                    <b>#{id.slice(0, 8).toUpperCase()}</b>
                    <p className="text-neutral-500">
                      {created.toLocaleDateString("en-GB", {
                        timeZone: "Asia/Dhaka",
                        dateStyle: "medium",
                      })}
                    </p>
                  </div>
                  <b>{money(total)}</b>
                </summary>
                <div className="pb-5 grid gap-2">
                  {details.lines.map((l) => {
                    const p = catalog.find((i) => i.sku === l.sku);
                    return (
                      <p className="flex justify-between gap-2" key={l.sku}>
                        <span>
                          {p ? p.name + " · " + p.size : l.sku} × {l.quantity}
                        </span>
                        {money(l.price * l.quantity)}
                      </p>
                    );
                  })}
                  <p className="flex justify-between">
                    Delivery <span>{money(details.deliveryFee ?? 0)}</span>
                  </p>
                  <p className="break-words">
                    Cash on delivery · {details.address} {details.district}
                  </p>
                  <small className="break-all text-neutral-500">{id}</small>
                </div>
              </details>
            ))}
            <div className="flex gap-4 mt-5 text-sm underline">
              {page > 1 && <a href={"?page=" + (page - 1)}>Newer orders</a>}
              {more && <a href={"?page=" + (page + 1)}>Older orders</a>}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
