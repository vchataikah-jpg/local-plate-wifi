"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearStaffSession,
  clientIp,
  deviceCookie,
  setupSecretMatches,
  deviceLabel,
  hashPassword,
  requireStaff,
  setGuestSession,
  setStaffSession,
  staffExists,
  verifyPassword,
} from "./auth";
import { sql, transaction } from "./db";
import { countAttempts, recordAttempt, redeemCode, runDisable, runDisconnect, runExpire, runGenerate, runSale } from "./domain";
import { brandName, supportNote } from "./brand";
import { dollarsToCents, mbpsToKbps } from "./format";

export type FormState = { error: string } | null;

function clean(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

async function requestIp() {
  const headerStore = await headers();
  return clientIp(headerStore.get("x-forwarded-for"), headerStore.get("x-real-ip"));
}

export async function redeemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const headerStore = await headers();
  const result = await redeemCode({
    code: clean(formData.get("code"), 40),
    ip: clientIp(headerStore.get("x-forwarded-for"), headerStore.get("x-real-ip")),
    deviceId: await deviceCookie(),
    deviceLabel: deviceLabel(headerStore.get("user-agent")),
  });
  if (!result.ok) return { error: result.message };
  await setGuestSession(result.sessionId);
  redirect("/session");
}

export async function setupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!setupSecretMatches(String(formData.get("setupCode") ?? ""))) {
    return { error: "That setup code is wrong." };
  }
  const name = clean(formData.get("name"), 60);
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const business = clean(formData.get("business"), 60) || brandName;
  const support = clean(formData.get("support"), 240) || supportNote;
  if (name.length < 2) return { error: "Enter your name." };
  if (password.length < 8 || password.length > 72) return { error: "Use a password of at least 8 characters." };
  if (password !== confirm) return { error: "Those passwords do not match." };
  const id = randomUUID();
  const passwordHash = hashPassword(password);
  let created = false;
  try {
    created = await transaction(async (query) => {
      await query(`lock table staff in exclusive mode`);
      const rows = await query<{ count: number }>(`select count(*)::int as count from staff where role = 'owner'`);
      if (Number(rows[0]?.count ?? 0) > 0) return false;
      await query(
        `insert into staff (id, name, password_hash, role) values ($1, $2, $3, 'owner')`,
        [id, name, passwordHash],
      );
      await query(`update app_settings set business_name = $1, support_note = $2 where id = 1`, [business, support]);
      return true;
    });
  } catch {
    return { error: "An owner already exists. Sign in instead." };
  }
  if (!created) return { error: "An owner already exists. Sign in instead." };
  await setStaffSession(id);
  redirect("/desk");
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await staffExists())) redirect("/desk/setup");
  const bucket = `login:${await requestIp()}`;
  if ((await countAttempts(bucket)) >= 8) {
    return { error: "Too many sign-in attempts. Wait a few minutes." };
  }
  await recordAttempt(bucket);
  const name = clean(formData.get("name"), 60);
  const password = String(formData.get("password") ?? "");
  const rows = await sql<{ id: string; password_hash: string }>(
    `select id, password_hash from staff where lower(name) = lower($1)`,
    [name],
  );
  const staff = rows[0];
  if (!staff || !verifyPassword(password, staff.password_hash)) {
    return { error: "That name or password is wrong." };
  }
  await setStaffSession(staff.id);
  redirect("/desk");
}

export async function logoutAction() {
  await clearStaffSession();
  redirect("/desk/login");
}

export async function savePackageAction(formData: FormData) {
  const staff = await requireStaff();
  const id = clean(formData.get("id"), 40);
  const name = clean(formData.get("name"), 60);
  const description = clean(formData.get("description"), 180);
  const duration = Number(clean(formData.get("duration"), 6));
  const price = dollarsToCents(clean(formData.get("price"), 12));
  const down = mbpsToKbps(clean(formData.get("down"), 8));
  const up = mbpsToKbps(clean(formData.get("up"), 8));
  const devices = Number(clean(formData.get("devices"), 2));
  const active = formData.get("active") === "on";
  if (name.length < 2) redirect("/desk/packages?error=name");
  if (!Number.isInteger(duration) || duration < 1 || duration > 44_640) redirect("/desk/packages?error=duration");
  if (price === null) redirect("/desk/packages?error=price");
  if (down === null || up === null) redirect("/desk/packages?error=speed");
  if (!Number.isInteger(devices) || devices < 1 || devices > 10) redirect("/desk/packages?error=devices");
  const currencyRows = await sql<{ currency: string }>(`select currency from app_settings where id = 1`);
  const currency = currencyRows[0]?.currency ?? "USD";
  await transaction(async (query) => {
    if (id) {
      const updated = await query(
        `update packages
         set name = $2, duration_minutes = $3, price_cents = $4, download_kbps = $5,
             upload_kbps = $6, device_limit = $7, description = $8, active = $9
         where id = $1
         returning id`,
        [id, name, duration, price, down, up, devices, description, active],
      );
      if (!updated[0]) return;
    } else {
      await query(
        `insert into packages (
           id, name, duration_minutes, price_cents, currency, download_kbps, upload_kbps,
           device_limit, description, active
         ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [randomUUID(), name, duration, price, currency, down, up, devices, description, active],
      );
    }
    await query(
      `insert into audit_log (id, actor, action, target, detail) values ($1,$2,'package',$3,$4)`,
      [randomUUID(), staff.name, name, active ? "Active" : "Hidden"],
    );
  });
  redirect("/desk/packages?notice=saved");
}

export async function generateAction(formData: FormData) {
  const staff = await requireStaff();
  const quantity = Number(clean(formData.get("quantity"), 4));
  const result = await runGenerate({
    packageId: clean(formData.get("packageId"), 40),
    locationId: clean(formData.get("locationId"), 40),
    quantity,
    actor: staff.name,
  });
  if (!result.ok) redirect(`/desk/vouchers?error=${result.message === "No unused tokens are left for that package." ? "empty" : "generate"}`);
  redirect(`/desk/vouchers?batch=${result.batchId}`);
}

export async function sellAction(formData: FormData) {
  const staff = await requireStaff();
  const packageId = clean(formData.get("packageId"), 40);
  const packages = await sql<{ price_cents: number }>(
    `select price_cents from packages where id = $1`,
    [packageId],
  );
  const typed = clean(formData.get("amount"), 12);
  const amount = typed === "" ? (packages[0] ? Number(packages[0].price_cents) : null) : dollarsToCents(typed);
  if (amount === null) redirect("/desk/sales?error=amount");
  const result = await runSale({
    packageId,
    code: clean(formData.get("code"), 40),
    method: clean(formData.get("method"), 20),
    amountCents: amount,
    attendant: staff.name,
    note: clean(formData.get("note"), 280),
  });
  if (!result.ok) {
    const reason = result.message.includes("No unused")
      ? "stock"
      : result.message.includes("not available")
        ? "missing"
        : "sale";
    redirect(`/desk/sales?error=${reason}`);
  }
  redirect("/desk/sales?notice=sold");
}

export async function disableAction(formData: FormData) {
  const staff = await requireStaff();
  const result = await runDisable(clean(formData.get("code"), 40), staff.name);
  if (!result.ok) redirect("/desk/vouchers?error=disable");
  redirect("/desk/vouchers?notice=disabled");
}

export async function disconnectAction(formData: FormData) {
  const staff = await requireStaff();
  const result = await runDisconnect(clean(formData.get("id"), 40), staff.name);
  if (!result.ok) redirect("/desk/sessions?error=disconnect");
  redirect("/desk/sessions?notice=disconnected");
}

export async function expireAction(formData: FormData) {
  const staff = await requireStaff();
  const result = await runExpire(clean(formData.get("code"), 40), staff.name);
  if (!result.ok) redirect("/desk/sessions?error=expire");
  redirect("/desk/sessions?notice=expired");
}

export async function saveHotspotAction(formData: FormData) {
  const staff = await requireStaff();
  const id = clean(formData.get("id"), 40);
  const name = clean(formData.get("name"), 60);
  const ssid = clean(formData.get("ssid"), 60);
  const city = clean(formData.get("city"), 60);
  const status = clean(formData.get("status"), 20) === "offline" ? "offline" : "online";
  if (name.length < 2 || ssid.length < 2 || city.length < 2) redirect("/desk/hotspot?error=place");
  await transaction(async (query) => {
    if (id) {
      await query(
        `update locations set name = $2, ssid = $3, city = $4, status = $5 where id = $1`,
        [id, name, ssid, city, status],
      );
    } else {
      await query(
        `insert into locations (id, name, ssid, city, status) values ($1,$2,$3,$4,$5)`,
        [randomUUID(), name, ssid, city, status],
      );
    }
    await query(
      `insert into audit_log (id, actor, action, target, detail) values ($1,$2,'hotspot',$3,$4)`,
      [randomUUID(), staff.name, name, status],
    );
  });
  redirect("/desk/hotspot?notice=saved");
}

export async function saveSupportAction(formData: FormData) {
  const staff = await requireStaff();
  const business = clean(formData.get("business"), 60);
  const support = clean(formData.get("support"), 240);
  if (business.length < 2 || support.length < 2) redirect("/desk/hotspot?error=support");
  await sql(`update app_settings set business_name = $1, support_note = $2 where id = 1`, [business, support]);
  await sql(
    `insert into audit_log (id, actor, action, target, detail) values ($1,$2,'settings',$3,'Updated')`,
    [randomUUID(), staff.name, business],
  );
  redirect("/desk/hotspot?notice=saved");
}
