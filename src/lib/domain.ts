import { randomUUID } from "node:crypto";
import { ERRORS, generateCode, normalizeCode, type RedeemError } from "./codes.ts";
import { sql, transaction, type Query } from "./db.ts";
import { createGateway, type GrantResult, type HotspotGateway } from "./hotspot.ts";

export type RedeemResult =
  | { ok: true; sessionId: string; reconnected: boolean }
  | { ok: false; error: RedeemError; message: string };

type VoucherRow = {
  id: string;
  code: string;
  package_id: string;
  location_id: string;
  price_cents: number;
  currency: string;
  duration_minutes: number;
  download_kbps: number;
  upload_kbps: number;
  device_limit: number;
  status: string;
  expires_at: Date | string | null;
};

function fail(error: RedeemError): RedeemResult {
  return { ok: false, error, message: ERRORS[error] };
}

function at(value: Date | string | null): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function sweepExpired(query: Query, now: Date) {
  await query(
    `update sessions
     set status = 'expired', ended_at = $1
     where status = 'connected'
       and voucher_id in (
         select id from vouchers
         where status = 'active' and expires_at is not null and expires_at <= $1
       )`,
    [now],
  );
  await query(
    `update vouchers
     set status = 'expired'
     where status = 'active' and expires_at is not null and expires_at <= $1`,
    [now],
  );
}

async function audit(query: Query, actor: string, action: string, target: string, detail: string) {
  await query(
    `insert into audit_log (id, actor, action, target, detail, created_at)
     values ($1, $2, $3, $4, $5, now())`,
    [randomUUID(), actor, action, target, detail],
  );
}

async function openSession(
  query: Query,
  voucher: VoucherRow,
  deviceId: string,
  deviceLabel: string,
  now: Date,
  grant: Extract<GrantResult, { ok: true }>,
) {
  const id = randomUUID();
  await query(
    `insert into sessions (
       id, voucher_id, location_id, device_id, device_label, status, started_at, last_seen_at,
       download_bytes, upload_bytes, gateway_ref, rate_limit, session_timeout, simultaneous_use
     ) values ($1,$2,$3,$4,$5,'connected',$6,$6,0,0,$7,$8,$9,$10)`,
    [
      id,
      voucher.id,
      voucher.location_id,
      deviceId,
      deviceLabel,
      now,
      grant.ref,
      grant.rateLimit,
      grant.sessionTimeout,
      grant.simultaneousUse,
    ],
  );
  return id;
}

export async function activateVoucher(
  query: Query,
  input: {
    code: string;
    deviceId: string;
    deviceLabel: string;
    now: Date;
    gateway: HotspotGateway;
  },
): Promise<RedeemResult> {
  const code = normalizeCode(input.code);
  if (!code) return fail("not_found");
  await sweepExpired(query, input.now);
  const rows = await query<VoucherRow>(
    `select id, code, package_id, location_id, price_cents, currency, duration_minutes,
            download_kbps, upload_kbps, device_limit, status, expires_at
     from vouchers
     where code = $1
     for update`,
    [code],
  );
  const voucher = rows[0];
  if (!voucher) return fail("not_found");
  if (voucher.status === "disabled") return fail("disabled");
  if (voucher.status === "refunded") return fail("already_used");
  if (voucher.status === "expired") return fail("expired");

  const sales = await query<{ status: string }>(
    `select status from sales where voucher_id = $1 order by created_at desc limit 1`,
    [voucher.id],
  );
  const sale = sales[0]?.status ?? null;
  if (sale === "pending" || sale === "failed" || sale === "cancelled") {
    return fail("payment_not_confirmed");
  }

  const grantFor = (expiresAt: Date) =>
    input.gateway.grant({
      code: voucher.code,
      downloadKbps: Number(voucher.download_kbps),
      uploadKbps: Number(voucher.upload_kbps),
      expiresAt,
      deviceLimit: Number(voucher.device_limit),
      now: input.now,
    });

  if (voucher.status === "active") {
    const expiresAt = at(voucher.expires_at);
    if (!expiresAt || expiresAt.getTime() <= input.now.getTime()) {
      await query(`update vouchers set status = 'expired' where id = $1`, [voucher.id]);
      await query(
        `update sessions set status = 'expired', ended_at = $2
         where voucher_id = $1 and status = 'connected'`,
        [voucher.id, input.now],
      );
      return fail("expired");
    }
    const connected = await query<{ id: string; device_id: string | null }>(
      `select id, device_id from sessions
       where voucher_id = $1 and status = 'connected'
       order by started_at`,
      [voucher.id],
    );
    const same = connected.find((session) => session.device_id === input.deviceId);
    if (same) {
      await query(`update sessions set last_seen_at = $2 where id = $1`, [same.id, input.now]);
      return { ok: true, sessionId: same.id, reconnected: true };
    }
    if (connected.length >= Number(voucher.device_limit)) return fail("too_many_devices");
    const grant = await grantFor(expiresAt);
    if (!grant.ok) return fail("router_denied");
    const sessionId = await openSession(query, voucher, input.deviceId, input.deviceLabel, input.now, grant);
    return { ok: true, sessionId, reconnected: true };
  }

  if (voucher.status !== "available" && voucher.status !== "sold") return fail("already_used");

  const expiresAt = new Date(input.now.getTime() + Number(voucher.duration_minutes) * 60_000);
  const grant = await grantFor(expiresAt);
  if (!grant.ok) return fail("router_denied");
  await query(
    `update vouchers set status = 'active', activated_at = $2, expires_at = $3 where id = $1`,
    [voucher.id, input.now, expiresAt],
  );
  const sessionId = await openSession(query, voucher, input.deviceId, input.deviceLabel, input.now, grant);
  return { ok: true, sessionId, reconnected: false };
}

export async function countAttempts(bucket: string): Promise<number> {
  await sql(`delete from redeem_attempts where created_at < now() - interval '1 day'`);
  const rows = await sql<{ count: number }>(
    `select count(*)::int as count
     from redeem_attempts
     where ip = $1 and created_at > now() - interval '10 minutes'`,
    [bucket],
  );
  return Number(rows[0]?.count ?? 0);
}

export async function recordAttempt(bucket: string) {
  await sql(`insert into redeem_attempts (id, ip) values ($1, $2)`, [randomUUID(), bucket.slice(0, 80)]);
}

export async function redeemCode(input: {
  code: string;
  ip: string;
  deviceId: string;
  deviceLabel: string;
}): Promise<RedeemResult> {
  const bucket = `redeem:${input.ip}`;
  if ((await countAttempts(bucket)) >= 20) return fail("rate_limited");
  await recordAttempt(bucket);
  return transaction((query) =>
    activateVoucher(query, {
      code: input.code,
      deviceId: input.deviceId,
      deviceLabel: input.deviceLabel,
      now: new Date(),
      gateway: createGateway(),
    }),
  );
}

const METHODS = new Set(["cash", "mobile", "attendant"]);

export async function sellVoucher(
  query: Query,
  input: {
    packageId: string;
    code: string;
    method: string;
    amountCents: number;
    attendant: string;
    note: string;
  },
): Promise<{ ok: true; code: string } | { ok: false; message: string }> {
  if (!METHODS.has(input.method)) return { ok: false, message: "Choose a payment method." };
  const wanted = input.code ? normalizeCode(input.code) : "";
  const rows = await query<{ id: string; code: string; currency: string }>(
    `select id, code, currency
     from vouchers
     where package_id = $1
       and status = 'available'
       and ($2 = '' or code = $2)
     order by created_at
     limit 1
     for update`,
    [input.packageId, wanted],
  );
  const voucher = rows[0];
  if (!voucher) {
    return {
      ok: false,
      message: wanted
        ? "That token is not available for this package."
        : "No unused tokens are left for that package.",
    };
  }
  await query(
    `insert into sales (
       id, voucher_id, amount_cents, currency, method, status, attendant_name, notes
     ) values ($1,$2,$3,$4,$5,'confirmed',$6,$7)`,
    [randomUUID(), voucher.id, input.amountCents, voucher.currency, input.method, input.attendant, input.note],
  );
  await query(`update vouchers set status = 'sold', sold_at = now() where id = $1`, [voucher.id]);
  await audit(query, input.attendant, "sale", voucher.code, input.method);
  return { ok: true, code: voucher.code };
}

export async function generateBatch(
  query: Query,
  input: { packageId: string; locationId: string; quantity: number; actor: string },
): Promise<{ ok: true; batchId: string; codes: string[] } | { ok: false; message: string }> {
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 100) {
    return { ok: false, message: "Generate between 1 and 100 tokens." };
  }
  const packages = await query<{
    price_cents: number;
    currency: string;
    duration_minutes: number;
    download_kbps: number;
    upload_kbps: number;
    device_limit: number;
  }>(
    `select price_cents, currency, duration_minutes, download_kbps, upload_kbps, device_limit
     from packages where id = $1`,
    [input.packageId],
  );
  const plan = packages[0];
  if (!plan) return { ok: false, message: "Choose a package." };
  const locations = await query<{ id: string }>(`select id from locations where id = $1`, [input.locationId]);
  if (!locations[0]) return { ok: false, message: "Choose a hotspot." };

  let codes = Array.from({ length: input.quantity }, () => generateCode());
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const existing = await query<{ code: string }>(
      `select code from vouchers where code = any($1::text[])`,
      [codes],
    );
    if (existing.length === 0 && new Set(codes).size === codes.length) break;
    const taken = new Set(existing.map((row) => row.code));
    codes = codes.map((code) => (taken.has(code) ? generateCode() : code));
  }
  if (new Set(codes).size !== codes.length) {
    return { ok: false, message: "Could not generate unique tokens. Try again." };
  }

  const batchId = randomUUID();
  await query(
    `insert into voucher_batches (id, package_id, location_id, quantity, created_by)
     values ($1,$2,$3,$4,$5)`,
    [batchId, input.packageId, input.locationId, input.quantity, input.actor],
  );
  for (const code of codes) {
    await query(
      `insert into vouchers (
         id, code, batch_id, package_id, location_id, price_cents, currency, duration_minutes,
         download_kbps, upload_kbps, device_limit, status
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'available')`,
      [
        randomUUID(),
        code,
        batchId,
        input.packageId,
        input.locationId,
        plan.price_cents,
        plan.currency,
        plan.duration_minutes,
        plan.download_kbps,
        plan.upload_kbps,
        plan.device_limit,
      ],
    );
  }
  await audit(query, input.actor, "generate", batchId, `${input.quantity} tokens`);
  return { ok: true, batchId, codes };
}

export async function disableVoucher(query: Query, code: string, actor: string) {
  const normalized = normalizeCode(code);
  const rows = await query<{ id: string; status: string }>(
    `select id, status from vouchers where code = $1 for update`,
    [normalized],
  );
  const voucher = rows[0];
  if (!voucher) return { ok: false as const, message: "Token not found." };
  if (voucher.status === "expired" || voucher.status === "refunded") {
    return { ok: false as const, message: "That token is already finished." };
  }
  await query(`update vouchers set status = 'disabled' where id = $1`, [voucher.id]);
  await query(
    `update sessions set status = 'revoked', ended_at = now()
     where voucher_id = $1 and status = 'connected'`,
    [voucher.id],
  );
  await audit(query, actor, "disable", normalized, "Disabled");
  return { ok: true as const };
}

export async function disconnectSession(query: Query, sessionId: string, actor: string) {
  const rows = await query<{ id: string; gateway_ref: string | null }>(
    `select id, gateway_ref from sessions where id = $1 and status = 'connected' for update`,
    [sessionId],
  );
  const session = rows[0];
  if (!session) return { ok: false as const, message: "That connection is already closed." };
  await createGateway().disconnect(session.gateway_ref ?? "");
  await query(
    `update sessions set status = 'disconnected', ended_at = now() where id = $1`,
    [session.id],
  );
  await audit(query, actor, "disconnect", session.id, "Disconnected");
  return { ok: true as const };
}

export async function expireVoucher(query: Query, code: string, actor: string) {
  const normalized = normalizeCode(code);
  const rows = await query<{ id: string }>(
    `select id from vouchers where code = $1 and status = 'active' for update`,
    [normalized],
  );
  if (!rows[0]) return { ok: false as const, message: "That token is not in use." };
  await query(`update vouchers set status = 'expired', expires_at = now() where id = $1`, [rows[0].id]);
  await query(
    `update sessions set status = 'expired', ended_at = now()
     where voucher_id = $1 and status = 'connected'`,
    [rows[0].id],
  );
  await audit(query, actor, "expire", normalized, "Ended early");
  return { ok: true as const };
}

export async function runSale(input: {
  packageId: string;
  code: string;
  method: string;
  amountCents: number;
  attendant: string;
  note: string;
}) {
  return transaction((query) => sellVoucher(query, input));
}

export async function runGenerate(input: {
  packageId: string;
  locationId: string;
  quantity: number;
  actor: string;
}) {
  return transaction((query) => generateBatch(query, input));
}

export async function runDisable(code: string, actor: string) {
  return transaction((query) => disableVoucher(query, code, actor));
}

export async function runDisconnect(sessionId: string, actor: string) {
  return transaction((query) => disconnectSession(query, sessionId, actor));
}

export async function runExpire(code: string, actor: string) {
  return transaction((query) => expireVoucher(query, code, actor));
}
