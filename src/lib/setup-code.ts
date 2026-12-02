import { timingSafeEqual } from "node:crypto";

export const SETUP_CODE = "@2026localplate";

export function setupSecretConfigured(): boolean {
  return SETUP_CODE.length >= 8;
}

export function setupSecretMatches(given: string): boolean {
  const offered = given.trim();
  if (SETUP_CODE.length < 8 || offered.length < 8 || offered.length > 200) return false;
  const left = Buffer.from(offered);
  const right = Buffer.from(SETUP_CODE);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
