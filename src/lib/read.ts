import { brandName, supportNote } from "./brand";
import { transaction, sql } from "./db";
import { sweepExpired } from "./domain";
import { asIso, asNumber, harareDayStart, harareMonthStart, harareWeekStart } from "./format";

export type PackageRow = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
  currency: string;
  downloadKbps: number;
  uploadKbps: number;
  deviceLimit: number;
  description: string;
  active: boolean;
};

type PackageSql = {
  id: string;
  name: string;
  duration_minutes: number;
  price_cents: number;
  currency: string;
  download_kbps: number;
  upload_kbps: number;
  device_limit: number;
  description: string;
  active: boolean;
};

function mapPackage(row: PackageSql): PackageRow {
  return {
    id: row.id,
    name: row.name,
    durationMinutes: asNumber(row.duration_minutes),
    priceCents: asNumber(row.price_cents),
    currency: row.currency,
    downloadKbps: asNumber(row.download_kbps),
    uploadKbps: asNumber(row.upload_kbps),
    deviceLimit: asNumber(row.device_limit),
    description: row.description,
    active: Boolean(row.active),
  };
}

export async function listPackages(activeOnly = false): Promise<PackageRow[]> {
  const rows = await sql<PackageSql>(
    `select id, name, duration_minutes, price_cents, currency, download_kbps, upload_kbps,
            device_limit, description, active
     from packages
     where ($1::boolean = false or active = true)
     order by duration_minutes`,
    [activeOnly],
  );
  return rows.map(mapPackage);
}

export async function settings() {
  const rows = await sql<{ business_name: string; currency: string; support_note: string }>(
    `select business_name, currency, support_note from app_settings where id = 1`,
  );
  return (
    rows[0] ?? {
      business_name: brandName,
      currency: "USD",
      support_note: supportNote,
    }
  );
}

export async function listLocations() {
  return sql<{ id: string; name: string; ssid: string; city: string; status: string }>(
    `select id, name, ssid, city, status from locations order by created_at`,
  );
}

export async function sampleTokens() {
  return sql<{ code: string; name: string; duration_minutes: number }>(
    `select v.code, p.name, p.duration_minutes
     from vouchers v
     join packages p on p.id = v.package_id
     where v.status = 'available' and v.batch_id = 'batch_seed'
     order by p.duration_minutes, v.code`,
  );
}

export async function rememberSweep() {
  await transaction((query) => sweepExpired(query, new Date()));
}

export async function listBatch(batchId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(batchId)) return [];
  return sql<{ code: string; name: string; status: string }>(
    `select v.code, p.name, v.status
     from vouchers v
     join packages p on p.id = v.package_id
     where v.batch_id = $1
     order by v.code`,
    [batchId],
  );
}

export async function dashboard() {
  await rememberSweep();
  const day = harareDayStart();
  const week = harareWeekStart();
  const month = harareMonthStart();
  const [salesToday] = await sql<{ count: number; revenue: number }>(
    `select count(*)::int as count, coalesce(sum(amount_cents), 0)::int as revenue
     from sales where status = 'confirmed' and created_at >= $1`,
    [day],
  );
  const [weekRevenue] = await sql<{ revenue: number }>(
    `select coalesce(sum(amount_cents), 0)::int as revenue
     from sales where status = 'confirmed' and created_at >= $1`,
    [week],
  );
  const [monthRevenue] = await sql<{ revenue: number }>(
    `select coalesce(sum(amount_cents), 0)::int as revenue
     from sales where status = 'confirmed' and created_at >= $1`,
    [month],
  );
  const [unused] = await sql<{ count: number }>(
    `select count(*)::int as count from vouchers where status = 'available'`,
  );
  const [active] = await sql<{ count: number }>(
    `select count(*)::int as count from vouchers where status = 'active'`,
  );
  const [connected] = await sql<{ count: number }>(
    `select count(*)::int as count from sessions where status = 'connected'`,
  );
  const [expired] = await sql<{ count: number }>(
    `select count(*)::int as count from vouchers where status = 'expired'`,
  );
  const locations = await listLocations();
  return {
    salesToday: asNumber(salesToday?.count),
    revenueToday: asNumber(salesToday?.revenue),
    revenueWeek: asNumber(weekRevenue?.revenue),
    revenueMonth: asNumber(monthRevenue?.revenue),
    unused: asNumber(unused?.count),
    active: asNumber(active?.count),
    connected: asNumber(connected?.count),
    expired: asNumber(expired?.count),
    locations,
  };
}

export async function listVouchers(search: string) {
  const term = search.trim().toUpperCase().replace(/[%_\\]/g, "").slice(0, 32);
  return sql<{
    code: string;
    status: string;
    price_cents: number;
    currency: string;
    name: string;
    expires_at: Date | string | null;
    created_at: Date | string;
  }>(
    `select v.code, v.status, v.price_cents, v.currency, p.name, v.expires_at, v.created_at
     from vouchers v
     join packages p on p.id = v.package_id
     where ($1 = '' or v.code like $2 or p.name ilike $3)
     order by v.created_at desc
     limit 100`,
    [term, `%${term}%`, `%${search.trim().slice(0, 40)}%`],
  );
}

export async function listSales() {
  return sql<{
    id: string;
    code: string;
    name: string;
    amount_cents: number;
    currency: string;
    method: string;
    status: string;
    attendant_name: string | null;
    created_at: Date | string;
  }>(
    `select s.id, v.code, p.name, s.amount_cents, s.currency, s.method, s.status, s.attendant_name, s.created_at
     from sales s
     join vouchers v on v.id = s.voucher_id
     join packages p on p.id = v.package_id
     order by s.created_at desc
     limit 100`,
  );
}

export async function listSessions() {
  await rememberSweep();
  return sql<{
    id: string;
    code: string;
    name: string;
    device_label: string | null;
    status: string;
    started_at: Date | string;
    expires_at: Date | string | null;
    download_bytes: number;
    upload_bytes: number;
    rate_limit: string | null;
    session_timeout: number | null;
  }>(
    `select s.id, v.code, p.name, s.device_label, s.status, s.started_at, v.expires_at,
            s.download_bytes, s.upload_bytes, s.rate_limit, s.session_timeout
     from sessions s
     join vouchers v on v.id = s.voucher_id
     join packages p on p.id = v.package_id
     order by s.started_at desc
     limit 100`,
  );
}

export async function guestSession(sessionId: string) {
  await rememberSweep();
  const rows = await sql<{
    id: string;
    status: string;
    started_at: Date | string;
    device_label: string | null;
    rate_limit: string | null;
    voucher_status: string;
    expires_at: Date | string | null;
    name: string;
    duration_minutes: number;
  }>(
    `select s.id, s.status, s.started_at, s.device_label, s.rate_limit,
            v.status as voucher_status, v.expires_at, p.name, p.duration_minutes
     from sessions s
     join vouchers v on v.id = s.voucher_id
     join packages p on p.id = v.package_id
     where s.id = $1`,
    [sessionId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    startedAt: asIso(row.started_at),
    deviceLabel: row.device_label ?? "This device",
    rateLimit: row.rate_limit,
    voucherStatus: row.voucher_status,
    expiresAt: asIso(row.expires_at),
    packageName: row.name,
    durationMinutes: asNumber(row.duration_minutes),
  };
}

export async function dailyReport() {
  await rememberSweep();
  const day = harareDayStart();
  const byPackage = await sql<{ name: string; count: number; revenue: number }>(
    `select p.name, count(*)::int as count, coalesce(sum(s.amount_cents), 0)::int as revenue
     from sales s
     join vouchers v on v.id = s.voucher_id
     join packages p on p.id = v.package_id
     where s.status = 'confirmed' and s.created_at >= $1
     group by p.name
     order by p.name`,
    [day],
  );
  const byMethod = await sql<{ method: string; count: number; revenue: number }>(
    `select method, count(*)::int as count, coalesce(sum(amount_cents), 0)::int as revenue
     from sales
     where status = 'confirmed' and created_at >= $1
     group by method
     order by method`,
    [day],
  );
  const [totals] = await sql<{ count: number; revenue: number }>(
    `select count(*)::int as count, coalesce(sum(amount_cents), 0)::int as revenue
     from sales where status = 'confirmed' and created_at >= $1`,
    [day],
  );
  const [unused] = await sql<{ count: number }>(
    `select count(*)::int as count from vouchers where status = 'available'`,
  );
  const [active] = await sql<{ count: number }>(
    `select count(*)::int as count from sessions where status = 'connected'`,
  );
  const [expired] = await sql<{ count: number }>(
    `select count(*)::int as count from vouchers where status = 'expired' and expires_at >= $1`,
    [day],
  );
  const [refunds] = await sql<{ count: number }>(
    `select count(*)::int as count from sales where status = 'refunded' and created_at >= $1`,
    [day],
  );
  const activity = await sql<{ actor: string | null; action: string; detail: string | null; created_at: Date | string }>(
    `select actor, action, detail, created_at from audit_log order by created_at desc limit 8`,
  );
  return {
    byPackage,
    byMethod,
    sales: asNumber(totals?.count),
    revenue: asNumber(totals?.revenue),
    unused: asNumber(unused?.count),
    active: asNumber(active?.count),
    expired: asNumber(expired?.count),
    refunds: asNumber(refunds?.count),
    activity,
  };
}

export async function printableTokens() {
  return sql<{ code: string; name: string; duration_minutes: number; price_cents: number; currency: string }>(
    `select v.code, p.name, v.duration_minutes, v.price_cents, v.currency
     from vouchers v
     join packages p on p.id = v.package_id
     where v.status = 'available'
     order by p.duration_minutes, v.code
     limit 100`,
  );
}
