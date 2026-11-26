import assert from "node:assert/strict";
import test from "node:test";
import { CODE_ALPHABET, ERRORS, generateCode, maskCode, normalizeCode } from "./codes.ts";

test("voucher codes avoid lookalike characters and stay grouped", () => {
  assert.equal(CODE_ALPHABET.includes("0"), false);
  assert.equal(CODE_ALPHABET.includes("O"), false);
  assert.equal(CODE_ALPHABET.includes("1"), false);
  assert.equal(CODE_ALPHABET.includes("I"), false);
  const code = generateCode(Uint8Array.from([0, 31, 10, 20, 5, 8, 15, 30]));
  assert.match(code, /^WH-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/);
  assert.equal(normalizeCode(" wh-7k4m-9q2p "), "WH-7K4M-9Q2P");
  assert.equal(normalizeCode("wh7k4m9q2p"), "WH-7K4M-9Q2P");
  assert.equal(maskCode("WH-7K4M-9Q2P"), "WH-····-9Q2P");
});

test("customer errors stay in plain language", () => {
  assert.equal(ERRORS.not_found, "Token not found.");
  assert.equal(ERRORS.expired, "Token expired.");
  assert.equal(ERRORS.disabled, "Token disabled by administrator.");
  assert.equal(ERRORS.too_many_devices, "Too many devices.");
  assert.equal(ERRORS.payment_not_confirmed, "Payment not confirmed.");
  assert.equal(ERRORS.router_denied.includes("400"), false);
});
