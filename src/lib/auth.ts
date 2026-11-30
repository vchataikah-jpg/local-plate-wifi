import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { brandName, supportNote } from "./brand";
import { sql } from "./db";

const STAFF_COOKIE = "wh_staff";
const GUEST_COOKIE = "wh_guest";
const DEVICE_COOKIE = "wh_device";

export type Staff = { id: string; name: string; role: string };

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
    secure: process.env.NODE_ENV === "production",
  };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const actual = Buffer.from(hash, "hex");
  const expected = scryptSync(password, salt, 32);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export async function signingKey(): Promise<string> {
  const rows = await sql<{ session_key: string | null }>(
    `select session_key from app_settings where id = 1`,
  );
  if (rows[0]?.session_key) return rows[0].session_key;
  const key = randomBytes(32).toString("hex");
  if (rows[0]) {
    await sql(`update app_settings set session_key = $1 where id = 1 and session_key is null`, [key]);
  } else {
    await sql(
      `insert into app_settings (id, business_name, currency, support_note, session_key)
       values (1, $2, 'USD', $3, $1)
       on conflict (id) do update set session_key = coalesce(app_settings.session_key, excluded.session_key)`,
      [key, brandName, supportNote],
    );
  }
  const again = await sql<{ session_key: string }>(`select session_key from app_settings where id = 1`);
  return again[0]?.session_key || key;
}

function sign(body: string, key: string) {
  return createHmac("sha256", key).update(body).digest("base64url");
}

export async function setStaffSession(id: string) {
  const key = await signingKey();
  const body = Buffer.from(JSON.stringify({ id, exp: Date.now() + 1000 * 60 * 60 * 12 })).toString("base64url");
  const jar = await cookies();
  jar.set(STAFF_COOKIE, `${body}.${sign(body, key)}`, cookieOptions(60 * 60 * 12));
}

export async function clearStaffSession() {
  const jar = await cookies();
  jar.set(STAFF_COOKIE, "", { ...cookieOptions(0), maxAge: 0 });
}

export async function getStaff(): Promise<Staff | null> {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE)?.value;
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const key = await signingKey();
  const expected = sign(body, key);
  const actual = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) return null;
  let payload: { id?: string; exp?: number };
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { id?: string; exp?: number };
  } catch {
    return null;
  }
  if (!payload.id || !payload.exp || payload.exp < Date.now()) return null;
  const rows = await sql<Staff>(`select id, name, role from staff where id = $1`, [payload.id]);
  return rows[0] ?? null;
}

export async function requireStaff(): Promise<Staff> {
  const staff = await getStaff();
  if (staff) return staff;
  if (!(await staffExists())) redirect("/desk/setup");
  redirect("/desk/login");
}

export async function staffExists(): Promise<boolean> {
  const rows = await sql<{ count: number }>(`select count(*)::int as count from staff`);
  return Number(rows[0]?.count ?? 0) > 0;
}

export async function setGuestSession(sessionId: string) {
  const jar = await cookies();
  jar.set(GUEST_COOKIE, sessionId, cookieOptions(60 * 60 * 36));
}

export async function guestSessionId(): Promise<string | null> {
  const jar = await cookies();
  const value = jar.get(GUEST_COOKIE)?.value ?? "";
  return /^[0-9a-f-]{36}$/i.test(value) ? value : null;
}

export async function deviceCookie(): Promise<string> {
  const jar = await cookies();
  const current = jar.get(DEVICE_COOKIE)?.value ?? "";
  if (/^[0-9a-f-]{36}$/i.test(current)) return current;
  const id = crypto.randomUUID();
  jar.set(DEVICE_COOKIE, id, cookieOptions(60 * 60 * 24 * 400));
  return id;
}

const IP_ADDRESS = /^[0-9a-fA-F:.]{3,64}$/;

export function setupSecretConfigured(): boolean {
  return (process.env.DESK_SETUP_SECRET ?? "").trim().length >= 8;
}

export function setupSecretMatches(given: string): boolean {
  const expected = (process.env.DESK_SETUP_SECRET ?? "").trim();
  const offered = given.trim();
  if (expected.length < 8 || offered.length < 8 || offered.length > 200) return false;
  const left = Buffer.from(offered);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function clientIp(forwardedFor: string | null, realIp?: string | null): string {
  const forwarded = (forwardedFor ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => IP_ADDRESS.test(part));
  const pinned = forwarded.at(-1);
  if (pinned) return pinned;
  const real = (realIp ?? "").trim();
  if (IP_ADDRESS.test(real)) return real;
  return "local";
}

export function deviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? "";
  if (/iPad|Tablet/i.test(ua)) return "Tablet";
  if (/Mobile|iPhone|Android/i.test(ua)) return "Phone";
  return "Browser";
}
