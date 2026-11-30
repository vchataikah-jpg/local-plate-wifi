import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { generateCode } from "./codes.ts";
import { sql, transaction } from "./db.ts";
import { activateVoucher, generateBatch, sellVoucher } from "./domain.ts";
import type { HotspotGateway } from "./hotspot.ts";

const deny: HotspotGateway = {
  async grant() {
    return { ok: false, reason: "router_denied" };
  },
  async disconnect() {},
};

const allow: HotspotGateway = {
  async grant(request) {
    return {
      ok: true,
      ref: `test:${request.code}`,
      rateLimit: "1M/3M",
      sessionTimeout: 3600,
      simultaneousUse: request.deviceLimit,
    };
  },
  async disconnect() {},
};

const now = new Date("2026-11-26T06:00:00.000Z");

async function makeVoucher(status = "available") {
  const code = generateCode();
  await sql(
    `insert into vouchers (
       id, code, package_id, location_id, price_cents, currency, duration_minutes,
       download_kbps, upload_kbps, device_limit, status
     ) values ($1,$2,'pkg_hour','loc_trial',50,'USD',60,3000,1000,1,$3)`,
    [randomUUID(), code, status],
  );
  return code;
}

test("voucher clock starts once, reconnects, and fails closed", async () => {
  const fresh = await makeVoucher();
  const denied = await transaction((query) =>
    activateVoucher(query, {
      code: fresh,
      deviceId: "phone-a",
      deviceLabel: "Phone",
      now,
      gateway: deny,
    }),
  );
  assert.equal(denied.ok, false);
  if (!denied.ok) assert.equal(denied.error, "router_denied");
  const still = await sql<{ status: string; activated_at: Date | null }>(
    `select status, activated_at from vouchers where code = $1`,
    [fresh],
  );
  assert.equal(still[0]?.status, "available");
  assert.equal(still[0]?.activated_at, null);

  const first = await transaction((query) =>
    activateVoucher(query, {
      code: fresh,
      deviceId: "phone-a",
      deviceLabel: "Phone",
      now,
      gateway: allow,
    }),
  );
  assert.equal(first.ok, true);
  if (!first.ok) return;
  const saved = await sql<{ status: string; expires_at: Date | string; price_cents: number }>(
    `select status, expires_at, price_cents from vouchers where code = $1`,
    [fresh],
  );
  const expiry = new Date(saved[0].expires_at).toISOString();
  assert.equal(saved[0].status, "active");
  assert.equal(expiry, "2026-11-26T07:00:00.000Z");
  assert.equal(Number(saved[0].price_cents), 50);

  await sql(`update packages set price_cents = 900 where id = 'pkg_hour'`);
  const priced = await sql<{ price_cents: number }>(
    `select price_cents from vouchers where code = $1`,
    [fresh],
  );
  assert.equal(Number(priced[0].price_cents), 50);
  await sql(`update packages set price_cents = 50 where id = 'pkg_hour'`);

  const again = await transaction((query) =>
    activateVoucher(query, {
      code: fresh,
      deviceId: "phone-a",
      deviceLabel: "Phone",
      now: new Date("2026-11-26T06:20:00.000Z"),
      gateway: allow,
    }),
  );
  assert.equal(again.ok, true);
  if (again.ok) assert.equal(again.sessionId, first.sessionId);
  const sameExpiry = await sql<{ expires_at: Date | string }>(
    `select expires_at from vouchers where code = $1`,
    [fresh],
  );
  assert.equal(new Date(sameExpiry[0].expires_at).toISOString(), expiry);

  const other = await transaction((query) =>
    activateVoucher(query, {
      code: fresh,
      deviceId: "phone-b",
      deviceLabel: "Phone",
      now: new Date("2026-11-26T06:25:00.000Z"),
      gateway: allow,
    }),
  );
  assert.equal(other.ok, false);
  if (!other.ok) assert.equal(other.error, "too_many_devices");

  const disabled = await makeVoucher("disabled");
  const blocked = await transaction((query) =>
    activateVoucher(query, {
      code: disabled,
      deviceId: "phone-a",
      deviceLabel: "Phone",
      now,
      gateway: allow,
    }),
  );
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.error, "disabled");

  const pendingCode = await makeVoucher("sold");
  const pendingId = await sql<{ id: string }>(`select id from vouchers where code = $1`, [pendingCode]);
  await sql(
    `insert into sales (id, voucher_id, amount_cents, currency, method, status, attendant_name)
     values ($1,$2,50,'USD','mobile','pending','Test')`,
    [randomUUID(), pendingId[0].id],
  );
  const unpaid = await transaction((query) =>
    activateVoucher(query, {
      code: pendingCode,
      deviceId: "phone-a",
      deviceLabel: "Phone",
      now,
      gateway: allow,
    }),
  );
  assert.equal(unpaid.ok, false);
  if (!unpaid.ok) assert.equal(unpaid.error, "payment_not_confirmed");

  const stock = await makeVoucher();
  const sold = await transaction((query) =>
    sellVoucher(query, {
      packageId: "pkg_hour",
      code: stock,
      method: "cash",
      amountCents: 50,
      attendant: "Test",
      note: "",
    }),
  );
  assert.equal(sold.ok, true);
  const twice = await transaction((query) =>
    sellVoucher(query, {
      packageId: "pkg_hour",
      code: stock,
      method: "cash",
      amountCents: 50,
      attendant: "Test",
      note: "",
    }),
  );
  assert.equal(twice.ok, false);

  const batch = await transaction((query) =>
    generateBatch(query, {
      packageId: "pkg_hour",
      locationId: "loc_trial",
      quantity: 3,
      actor: "Test",
    }),
  );
  assert.equal(batch.ok, true);
  if (batch.ok) {
    assert.equal(batch.codes.length, 3);
    assert.equal(new Set(batch.codes).size, 3);
    for (const code of batch.codes) {
      assert.match(code, /^LP-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    }
  }

  const missing = await transaction((query) =>
    activateVoucher(query, {
      code: "LP-ZZZZ-ZZZZ",
      deviceId: "phone-a",
      deviceLabel: "Phone",
      now,
      gateway: allow,
    }),
  );
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.message, "Token not found.");
});
