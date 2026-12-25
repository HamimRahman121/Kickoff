import test from "node:test";
import assert from "node:assert/strict";
import { createServer, type AddressInfo } from "node:net";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { NextRequest } from "next/server";
import { setup } from "@/shared/api/setup";
import { dataSource } from "@/shared/api/http";
import { pendingEmails, users } from "@/shared/api/schema";
import { login, verify } from "../handlers/session.handlers";
import { startVerification } from "./verification-service";

// Minimal SMTP server that records messages and can refuse recipients.
function smtpServer() {
  const messages: string[] = [];
  const state = { refuse: false };
  const server = createServer((socket) => {
    let buffer = "",
      data = false;
    const reply = (line: string) => socket.write(line + "\r\n");
    socket.on("error", () => {});
    reply("220 test");
    socket.on("data", (chunk) => {
      buffer += chunk;
      while (true) {
        const mark = data ? "\r\n.\r\n" : "\r\n";
        const end = buffer.indexOf(mark);
        if (end < 0) return;
        const part = buffer.slice(0, end);
        buffer = buffer.slice(end + mark.length);
        if (data) {
          messages.push(part);
          data = false;
          reply("250 queued");
        } else if (part === "DATA") {
          data = true;
          reply("354 go");
        } else if (part === "QUIT") {
          reply("221 bye");
          socket.end();
        } else if (state.refuse && part.startsWith("RCPT")) reply("550 no");
        else reply("250 ok");
      }
    });
  });
  return { server, messages, state };
}
const decode = (raw: string) =>
  /quoted-printable/i.test(raw)
    ? raw
        .replace(/=\r\n/g, "")
        .replace(/=([0-9A-F]{2})/g, (_, h) =>
          String.fromCharCode(parseInt(h, 16)),
        )
    : raw;

test("sign-up through an SMTP verification email", async (t) => {
  const { server, messages, state } = smtpServer();
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => server.close());
  const client = new PGlite();
  t.after(() => client.close());
  const db = drizzle(client);
  await setup(db);
  t.mock.method(dataSource, "database", async () => db);
  const log = t.mock.method(console, "error", () => {});
  Object.assign(process.env, {
    APP_ORIGIN: "https://shop.example",
    AUTH_EMAIL_FROM: "Kickoff <sender@example.test>",
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: String((server.address() as AddressInfo).port),
  });
  const request = (data: unknown) =>
    new NextRequest("https://shop.example/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
  const credentials = {
    email: "new@example.com",
    password: "test-password-number-one",
  };

  // A failed delivery leaves nothing pending and does not log the address.
  state.refuse = true;
  await assert.rejects(startVerification(db, credentials.email, false), {
    status: 503,
  });
  assert.equal((await db.select().from(pendingEmails)).length, 0);
  assert.equal(log.mock.callCount(), 1);
  assert.ok(!log.mock.calls[0].arguments.join(" ").includes("new@example"));
  state.refuse = false;

  await startVerification(db, credentials.email, true);
  assert.equal(messages.length, 1);
  assert.match(messages[0], /^To: new@example\.com\r$/m);
  const link = decode(messages[0]).match(
    /https:\/\/shop\.example\/auth\/verify\?bag=1#([a-f0-9]{64})/,
  );
  assert.ok(link);

  // No account exists until the link is used, and it works once.
  assert.equal((await db.select().from(users)).length, 0);
  assert.equal((await login(request(credentials))).status, 401);
  const finish = {
    name: "New User",
    password: credentials.password,
    token: link[1],
  };
  assert.equal((await verify(request(finish))).status, 200);
  assert.equal((await verify(request(finish))).status, 400);
  const res = await login(request(credentials));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).user.role, "customer");
});
