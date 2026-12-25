import { startVerification } from "./verification-service";
import { adminAuth, verify } from "../handlers/session.handlers";
import { users, pendingEmails } from "@/shared/api/schema";
import { adminCookie, sessionCookie } from "../constants/session";
import { dashboard } from "@/modules/admin/dashboard/services/dashboard-service";
import { dataSource } from "@/shared/api/http";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { NextRequest } from "next/server";
import { setup } from "@/shared/api/setup";
import { createAdmin } from "./auth-service";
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
  await createAdmin(db, { ...admin, name: "Admin" });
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
  process.env.APP_ORIGIN = "https://example.test";
  process.env.AUTH_EMAIL_FROM = "sender@example.test";
  process.env.RESEND_API_KEY = "fake";
  const emails: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, options: RequestInit) => {
      emails.push(JSON.parse(String(options.body)).text);
      return new Response("{}");
    },
  );
  await startVerification(db, admin.email, false);
  assert.equal(emails.length, 0);
  await startVerification(db, credentials.email, true);
  assert.equal((await db.select().from(users)).length, 1);
  assert.equal((await db.select().from(sessions)).length, 0);
  assert.equal((await login(request(credentials))).status, 401);
  const old = emails[0].split("#")[1];
  assert.notEqual((await db.select().from(pendingEmails))[0].digest, old);
  await startVerification(db, credentials.email, true);
  const finish = {
    name: customer.name,
    password: credentials.password,
    token: emails[1].split("#")[1],
  };
  assert.equal((await verify(request({ ...finish, token: old }))).status, 400);
  assert.equal(
    (await verify(request({ ...finish, role: "admin" }))).status,
    400,
  );
  const results = await Promise.all([
    verify(request(finish)),
    verify(request(finish)),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  assert.equal((await db.select().from(sessions)).length, 0);
  await startVerification(db, credentials.email, false);
  assert.equal(emails.length, 2);
  assert.equal((await login(request(admin))).status, 401);
  assert.equal((await adminAuth.login(request(credentials))).status, 401);
  assert.equal(
    (await login(request({ ...credentials, password: "wrong-password" })))
      .status,
    401,
  );
  async function signIn(data: typeof credentials, handler = login) {
    const res = await handler(request(data));
    assert.equal(res.status, 200);
    const header = res.headers.get("set-cookie")!;
    assert.match(header, /HttpOnly/i);
    return header.split(";")[0];
  }
  const cookie = await signIn(credentials);
  const root = await signIn(admin, adminAuth.login);
  assert.ok(cookie.startsWith(sessionCookie + "="));
  assert.ok(root.startsWith(adminCookie + "="));
  const both = cookie + "; " + root;
  assert.equal((await adminAuth.session(request(undefined, both))).status, 200);
  assert.equal((await session(request(undefined, root))).status, 401);
  assert.equal(
    (
      await adminAuth.session(
        request(undefined, adminCookie + "=" + cookie.split("=")[1]),
      )
    ).status,
    401,
  );
  assert.equal(
    (
      await session(
        request(undefined, sessionCookie + "=" + root.split("=")[1]),
      )
    ).status,
    401,
  );

  assert.equal((await session(request(undefined, cookie))).status, 200);
  assert.equal((await GET(request())).status, 401);
  assert.equal((await allOrders(request(undefined, cookie))).status, 401);
  const update = { sku: "0-S", stock: 25 };
  assert.equal(
    (await PATCH(request(update, cookie, undefined, "PATCH"))).status,
    401,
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
  assert.equal((await GET(request(undefined, root))).status, 401);
  assert.equal(
    (await (await allOrders(request(undefined, root))).json()).orders.length,
    2,
  );
  const adminToken = root.split("=")[1];
  await assert.rejects(dashboard(db, undefined, {}), { status: 401 });
  await assert.rejects(dashboard(db, cookie.split("=")[1], {}), {
    status: 401,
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
  assert.equal((await adminAuth.session(request(undefined, both))).status, 200);
  await db.update(sessions).set({ expires: new Date(0) });
  assert.equal((await allOrders(request(undefined, root))).status, 401);
});
