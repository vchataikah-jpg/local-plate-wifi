import { randomBytes } from "node:crypto";

export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type RedeemError =
  | "not_found"
  | "already_used"
  | "expired"
  | "disabled"
  | "too_many_devices"
  | "payment_not_confirmed"
  | "router_denied"
  | "rate_limited";

export const ERRORS: Record<RedeemError, string> = {
  not_found: "Token not found.",
  already_used: "Token already used.",
  expired: "Token expired.",
  disabled: "Token disabled by administrator.",
  too_many_devices: "Too many devices.",
  payment_not_confirmed: "Payment not confirmed.",
  router_denied: "The hotspot did not grant access. Ask the attendant to try again.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
};

export const CODE_PREFIX = "LP";

export function generateCode(bytes: Uint8Array = randomBytes(8)): string {
  let body = "";
  for (let index = 0; index < 8; index += 1) {
    body += CODE_ALPHABET[bytes[index % bytes.length] % CODE_ALPHABET.length];
  }
  return `${CODE_PREFIX}-${body.slice(0, 4)}-${body.slice(4)}`;
}

export function normalizeCode(input: string): string {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
  const body = cleaned.startsWith(CODE_PREFIX) ? cleaned.slice(CODE_PREFIX.length) : cleaned;
  if (body.length !== 8) return cleaned.slice(0, 32);
  return `${CODE_PREFIX}-${body.slice(0, 4)}-${body.slice(4)}`;
}

export function maskCode(code: string): string {
  const tail = code.replace(/[^A-Z0-9]/gi, "").slice(-4);
  return `${CODE_PREFIX}-····-${tail}`;
}
