import { dashboard } from "@/modules/admin/dashboard/services/dashboard-service";
import { dataSource } from "@/shared/api/http";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { NextRequest } from "next/server";
import { setup } from "@/shared/api/setup";
import { createAccount } from "./auth-service";
import { login, register, session, logout } from "../handlers/session.handlers";
import { GET, POST } from "@/app/api/orders/route";
import { GET as allOrders } from "@/app/api/admin/orders/route";
import { PATCH } from "@/app/api/admin/inventory/route";
import { sessions } from "@/shared/api/schema";

test("role boundaries, checkout ownership and session lifecycle", async (t) => {
  const client = new PGlite();
  t.after(() => client.close());
  const db = drizzle(client);
  await setup(db);
  await setup(db);
  t.mock.method(dataSource, "database", async () => db);
  const customer = {
    name: "Customer",
    email: "Example@example.com",
    password: "testing-only-long-password",
  };
  const credentials = {
    email: customer.email.toLowerCase(),
    password: customer.password,
  };
  const admin = { ...credentials, email: "admin@example.com" };
  await createAccount(db, { ...admin, name: "Admin" }, "admin");
  const request = (
    payload?: unknown,
    cookie = "",
    origin = "https://example.test",
    method = payload ? "POST" : "GET",
  ) =>
    new NextRequest("https://example.test/api", {
      method,
      headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
  assert.equal(
    (await register(request({ ...customer, role: "admin" }))).status,
    400,
  );
  assert.equal(
    (await register(request(customer, "", "https://other.test"))).status,
    403,
  );
  const result = await register(request(customer));
  assert.equal(result.status, 201);
  assert.equal(JSON.stringify(await result.json()).includes("password"), false);
  assert.equal((await register(request(customer))).status, 409);
  assert.equal(
    (await login(request({ ...credentials, password: "wrong-password" })))
      .status,
    401,
  );
  async function signIn(data: typeof credentials) {
    const res = await login(request(data));
    assert.equal(res.status, 200);
    const header = res.headers.get("set-cookie")!;
    assert.match(header, /HttpOnly/i);
    return header.split(";")[0];
  }
  const cookie = await signIn(credentials);
  const root = await signIn(admin);
  assert.equal((await session(request(undefined, cookie))).status, 200);
  assert.equal((await GET(request())).status, 401);
  assert.equal((await allOrders(request(undefined, cookie))).status, 403);
  const update = { sku: "0-S", stock: 25 };
  assert.equal(
    (await PATCH(request(update, cookie, undefined, "PATCH"))).status,
    403,
  );
  assert.equal(
    (await PATCH(request({ ...update, stock: -1 }, root, undefined, "PATCH")))
      .status,
    400,
  );
  assert.equal(
    (await PATCH(request(update, root, undefined, "PATCH"))).status,
    200,
  );
  const order = {
    id: crypto.randomUUID(),
    name: "Customer",
    phone: "01712345678",
    zone: "dhaka",
    district: "Dhaka",
    payment: "cod",
    deliveryFee: 60,
    address: "Example address",
    lines: [{ sku: "0-S", price: 1490, quantity: 1 }],
  };
  assert.equal((await POST(request(order, cookie))).status, 200);
  assert.equal((await POST(request(order, root))).status, 409);
  assert.equal(
    (await POST(request({ ...order, id: crypto.randomUUID() }))).status,
    200,
  );
  assert.equal(
    (await (await GET(request(undefined, cookie))).json()).orders.length,
    1,
  );
  assert.equal(
    (await (await GET(request(undefined, root))).json()).orders.length,
    0,
  );
  assert.equal(
    (await (await allOrders(request(undefined, root))).json()).orders.length,
    2,
  );
  const adminToken = root.split("=")[1];
  await assert.rejects(dashboard(db, undefined, {}), { status: 401 });
  await assert.rejects(dashboard(db, cookie.split("=")[1], {}), {
    status: 403,
  });
  const overview = await dashboard(db, adminToken, {});
  assert.equal(overview.series.at(-1)?.value, 3100);
  assert.equal(overview.series.at(-1)?.orders, 2);
  assert.equal(
    (
      await dashboard(db, adminToken, {
        view: "orders",
        q: "cust",
        zone: "dhaka",
      })
    ).count,
    2,
  );
  assert.equal(
    (
      await dashboard(db, adminToken, {
        view: "orders",
        q: "cust",
        zone: "outside",
      })
    ).count,
    0,
  );
  assert.equal(
    (
      await PATCH(
        request(
          { ...update, expected: { stock: 25, price: 1490 } },
          root,
          undefined,
          "PATCH",
        ),
      )
    ).status,
    409,
  );
  assert.equal((await logout(request({}, cookie))).status, 200);
  assert.equal((await session(request(undefined, cookie))).status, 401);
  await db.update(sessions).set({ expires: new Date(0) });
  assert.equal((await allOrders(request(undefined, root))).status, 401);
});
