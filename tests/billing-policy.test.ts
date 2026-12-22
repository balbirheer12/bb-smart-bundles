import { test } from "node:test";
import assert from "node:assert/strict";
import { isBillingRequired } from "../app/lib/billing-policy.ts";

const env = { BB_BILLING_MODE: "development", BB_DEV_SHOPS: "test-shop.myshopify.com, other-test.myshopify.com" };
test("allowlisted development store can test without a charge", () => {
  assert.equal(isBillingRequired("test-shop.myshopify.com", env), false);
});
test("a non-allowlisted merchant cannot bypass billing", () => {
  assert.equal(isBillingRequired("merchant.myshopify.com", env), true);
});
test("lookalike domains and wildcard entries cannot bypass billing", () => {
  assert.equal(isBillingRequired("test-shop.myshopify.com.evil.example", env), true);
  assert.equal(isBillingRequired("merchant.myshopify.com", { ...env, BB_DEV_SHOPS: "*.myshopify.com" }), true);
});
test("production required mode always requires billing even when allowlisted", () => {
  assert.equal(isBillingRequired("test-shop.myshopify.com", { ...env, BB_BILLING_MODE: "required" }), true);
});
test("missing mode or allowlist fails closed", () => {
  assert.equal(isBillingRequired("test-shop.myshopify.com", {}), true);
  assert.equal(isBillingRequired("test-shop.myshopify.com", { BB_BILLING_MODE: "development" }), true);
});
