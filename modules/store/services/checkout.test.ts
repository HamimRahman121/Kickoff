import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { setup } from "@/shared/api/setup";
import { inventory } from "@/shared/api/schema";
import { checkout, Conflict } from "./checkout";
import { eq } from "drizzle-orm";
test("checkout, replay, rollback and price integrity", async () => {
  const client = new PGlite();
  try {
    const db = drizzle(client);
    await setup(db);
    const line = { sku: "0-S", quantity: 8, price: 1490 };
    const input = {
      id: crypto.randomUUID(),
      name: "Test",
      phone: "01712345678",
      zone: "dhaka",
      district: "Dhaka",
      payment: "cod",
      deliveryFee: 60,
      address: "Example Road, Dhaka",
      lines: [line],
    };
    assert.equal((await checkout(db, input)).total, 11980);
    await checkout(db, { ...input, phone: "+৮৮০ ১৭১২-৩৪৫৬৭৮" });
    await assert.rejects(
      checkout(db, { ...input, zone: "outside", deliveryFee: 120 }),
      Conflict,
    );
    const outside = {
      ...input,
      id: crypto.randomUUID(),
      zone: "outside",
      district: "Sylhet",
      lines: [{ ...line, sku: "0-L", quantity: 1 }],
    };
    await assert.rejects(checkout(db, outside), Conflict);
    await assert.rejects(
      checkout(db, { ...outside, deliveryFee: 0 }),
      Conflict,
    );
    await assert.rejects(
      checkout(db, { ...outside, phone: "123", deliveryFee: 120 }),
    );
    await assert.rejects(checkout(db, { ...outside, zone: "bogus" }));
    assert.equal(
      (await checkout(db, { ...outside, deliveryFee: 120 })).total,
      1610,
    );
    assert.equal(
      (await db.select().from(inventory).where(eq(inventory.sku, "0-L")))[0]
        .stock,
      11,
    );
    const attempt = (lines: (typeof line)[]) =>
      checkout(db, { ...input, id: crypto.randomUUID(), lines });
    await assert.rejects(attempt([{ ...line, sku: "0-M" }, line]), Conflict);
    await assert.rejects(
      attempt([{ ...line, price: 1, quantity: 1 }]),
      Conflict,
    );
    await assert.rejects(attempt([line, line]));
    for (const [sku, stock] of [
      ["0-S", 4],
      ["0-M", 12],
    ] as const)
      assert.equal(
        (await db.select().from(inventory).where(eq(inventory.sku, sku)))[0]
          .stock,
        stock,
      );
  } finally {
    await client.close();
  }
});
