import assert from "node:assert/strict";
import test from "node:test";
import { accessAccept, mikrotikRateLimit, sessionTimeoutSeconds } from "./hotspot.ts";

test("wall-clock remainder becomes a MikroTik session timeout", () => {
  const now = new Date("2026-11-26T06:00:00.000Z");
  const expiresAt = new Date("2026-11-26T07:00:00.000Z");
  const accept = accessAccept({
    code: "WH-7K4M-9Q2P",
    downloadKbps: 3000,
    uploadKbps: 1000,
    expiresAt,
    deviceLimit: 1,
    now,
  });
  assert.equal(accept["Session-Timeout"], 3600);
  assert.equal(accept["Mikrotik-Rate-Limit"], "1M/3M");
  assert.equal(accept["Simultaneous-Use"], 1);
  assert.equal(mikrotikRateLimit(5000, 2000), "2M/5M");
  assert.equal(sessionTimeoutSeconds(now, expiresAt), 0);
});
