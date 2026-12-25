import { users, pendingEmails } from "@/shared/api/schema";
import { encodePassword } from "./auth-service";
import { startVerification } from "./verification-service";
import { verify, adminAuth } from "../handlers/session.handlers";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { NextRequest } from "next/server";
import { setup } from "@/shared/api/setup";
import { dataSource } from "@/shared/api/http";
import { login, changePassword, session } from "../handlers/session.handlers";
import { reset } from "../handlers/recovery.handlers";
import { deliverReset } from "./recovery-service";
import { accountData } from "./account-service";
import { sessions } from "@/shared/api/schema";
test("registration, admin gate, session revocation and single-use recovery", async (t) => {
  const client = new PGlite();
  t.after(() => client.close());
  const db = drizzle(client);
  await setup(db);
  t.mock.method(dataSource, "database", async () => db);
  const request = (data?: unknown, cookie = "", suffix = "") =>
    new NextRequest("https://shop.example/api" + suffix, {
      method: data ? "POST" : "GET",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify(data),
    });
  const credentials = {
    email: "user@example.com",
    password: "test-password-number-one",
  };
  process.env.APP_ORIGIN = "https://shop.example";
  process.env.AUTH_RESET_SECRET = crypto.randomUUID();
  let text = "";
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, init: RequestInit) => {
      text = JSON.parse(String(init.body)).text;
      return new Response("{}");
    },
  );
  process.env.RESEND_API_KEY = "fake";
  process.env.AUTH_EMAIL_FROM = "sender@example.test";
  const [legacy] = await db
    .insert(users)
    .values({
      name: "Old",
      email: credentials.email,
      passwordHash: await encodePassword(credentials.password),
    })
    .returning();
  assert.equal((await login(request(credentials))).status, 401);
  await deliverReset(db, credentials.email);
  assert.equal(text, "");
  await startVerification(db, credentials.email, false);
  const activation = () =>
    request({
      name: "Example User",
      password: credentials.password,
      token: text.split("#")[1],
    });
  await db.update(pendingEmails).set({ expires: new Date(0) });
  assert.equal((await verify(activation())).status, 400);
  await startVerification(db, credentials.email, false);
  assert.equal((await verify(activation())).status, 200);
  const registered = await login(request(credentials));
  assert.equal(registered.status, 200);
  const cookie = registered.headers.get("set-cookie")!.split(";")[0];
  const { user } = await (await session(request(undefined, cookie))).json();
  assert.equal(user.role, "customer");
  assert.equal(user.id, legacy.id);
  assert.equal(
    (await accountData(db, cookie.split("=")[1], 1)).user.id,
    user.id,
  );
  const denied = await adminAuth.login(request(credentials));
  assert.equal(denied.status, 401);
  assert.equal(denied.headers.get("set-cookie"), null);
  assert.equal((await db.select().from(sessions)).length, 1);
  const other = (await login(request(credentials))).headers
    .get("set-cookie")!
    .split(";")[0];
  const password = "test-password-number-two";
  assert.equal(
    (
      await changePassword(
        request({ currentPassword: "incorrect-password", password }, cookie),
      )
    ).status,
    401,
  );
  assert.equal(
    (
      await changePassword(
        request({ currentPassword: credentials.password, password }, cookie),
      )
    ).status,
    200,
  );
  for (const c of [cookie, other])
    assert.equal((await session(request(undefined, c))).status, 401);
  assert.equal((await login(request(credentials))).status, 401);
  const updated = await login(request({ ...credentials, password }));
  assert.equal(updated.status, 200);
  await deliverReset(db, credentials.email);
  const token = text.split("#")[1];
  const payload = { password: "third-password-test", token };
  assert.equal(
    (
      await reset(
        request({
          ...payload,
          token: token.slice(0, -1) + (token.endsWith("0") ? "1" : "0"),
        }),
      )
    ).status,
    400,
  );
  assert.equal((await reset(request(payload))).status, 200);
  assert.equal((await reset(request(payload))).status, 400);
  assert.equal((await db.select().from(sessions)).length, 0);
  assert.equal(
    (await login(request({ ...credentials, password: payload.password })))
      .status,
    200,
  );
});
