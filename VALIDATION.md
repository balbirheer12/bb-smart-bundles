# Validation notes
- Six node:test input validation tests passed (price, compare-at, unique component and quantity validation).
- Theme app block schema JSON parsed; JavaScript syntax check passed; Shopify AI Toolkit Liquid app-block validation passed.
- Seven Admin GraphQL operations passed Shopify 2026-10 schema validation (catalog image deprecation corrected and revalidated).
- Partner API activeSubscription query passed 2026-07 schema validation.
- No Shopify merchant credentials were supplied or used. No development-store installation, native bundle creation, actual checkout, billing or webhook integration test has run.
- A normal dependency installation failed while downloading Prisma's engine (ECONNRESET). See README for setup on your machine. This artifact is not a production release until install, build, typecheck and live integration tests pass.

- TypeScript/TSX syntax-only transpile passed for 19 app files, and all three TOML files parsed. This is not a full typecheck.

## v0.2 Vercel checks
- npm dependency resolution completed and package-lock.json includes the Vercel adapter.
- Prisma Client 6.19.3 generated successfully (the previous engine failure was resolved).
- React Router Vercel-targeted client and Node SSR production build passed. The adapter generated a Vercel build manifest.
- Full React Router typegen and TypeScript typecheck passed after declaring the app navigation custom element.
- 11 node:test tests passed, including five checks for test-shop-only billing bypass.
- A real Vercel deployment and migration against Neon, an authenticated Shopify install, inventory/cart/checkout, webhook delivery and actual billing are still untested. No real shop or host credentials were used.
