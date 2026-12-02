import assert from "node:assert/strict";
import test from "node:test";
import { SETUP_CODE, setupSecretConfigured, setupSecretMatches } from "./setup-code.ts";

test("the desk opens with the Local Plate setup code", () => {
  assert.equal(SETUP_CODE, "@2026localplate");
  assert.equal(setupSecretConfigured(), true);
  assert.equal(setupSecretMatches("  @2026localplate  "), true);
  assert.equal(setupSecretMatches("@2026localplat"), false);
  assert.equal(setupSecretMatches("@2026localplateX"), false);
  assert.equal(setupSecretMatches("short"), false);
});
