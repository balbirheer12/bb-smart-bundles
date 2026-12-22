/** Called only with the shop from Shopify's authenticated admin session. */
export function isBillingRequired(
  shop: string,
  env: { BB_BILLING_MODE?: string; BB_DEV_SHOPS?: string } = { BB_BILLING_MODE: process.env.BB_BILLING_MODE, BB_DEV_SHOPS: process.env.BB_DEV_SHOPS },
): boolean {
  if (env.BB_BILLING_MODE !== "development") return true;
  const normalized = shop.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(normalized)) return true;
  const allowed = (env.BB_DEV_SHOPS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase());
  return !allowed.includes(normalized);
}
