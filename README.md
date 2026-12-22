# BB Smart Bundles — Shopify development build (v0.2 Vercel)

An embedded Shopify app built from the official Shopify React Router template. This is a **development candidate**, not a reviewed or approved App Store release. The existing interactive demo remains separate.

## Implemented
- Authenticated merchant dashboard, scoped by the authenticated shop.
- Search and paginate the real Shopify product catalog.
- Native fixed product bundles with component quantities and generated parent variants. Native bundle inventory is managed by Shopify, not by an untrusted browser price.
- Durable PostgreSQL bundle operation record, status refresh, parent variant prices and comparison prices, descriptive metadata.
- Theme app block with offer selection, native variant menu, component photos/quantities, configurable colors and desktop/mobile font sizes, optional order personalization, Ajax cart addition. The theme block redirects to the cart rather than assuming a theme-specific cart drawer.
- Shopify session storage and authenticated uninstall/privacy webhooks.
- Vercel SSR configuration and deployment guide, Render blueprint and Dockerfile.

## Vercel deployment
See [VERCEL-SETUP.md](VERCEL-SETUP.md) for GitHub, Neon, Vercel, Shopify setup, migration, and development-store billing instructions.

## Requirements and local test
1. Install Node.js 22.20+ (or 24.5+), Git, PostgreSQL, and Shopify CLI: `npm install -g @shopify/cli@latest`.
2. Extract this source archive. Run `npm install` (or `npm ci` if a lockfile is present).
3. Create a database named bb_bundles (or start the included local-only PostgreSQL with `docker compose up -d`). Copy .env.example to .env, set DATABASE_URL and add your exact development shop to BB_DEV_SHOPS for no-charge testing. Do not expose credentials or commit .env. Run `npx prisma generate` and `npx prisma migrate deploy`.
4. In Shopify Developer Dashboard create a PUBLIC app in your own organization, or link your existing development-only app. From this folder run `shopify app config link` and follow the authenticated CLI prompts. Set the app name and scopes; ensure your linked configuration retains the webhooks and write_products scope from shopify.app.toml. The placeholder client_id and URLs must be replaced by the linked environment.
5. Run `shopify app dev`, choose your development store, install the app and open it in Shopify admin. CLI supplies the Shopify API key, secret and temporary app URL. Do not paste secrets into ChatGPT.
6. Create two or more active, non-bundle products in the dev store. Create a fixed bundle in this app, click Refresh status until READY, review all prices, generated variants and component quantities. In Shopify admin activate and publish the product to Online Store manually.
7. Open Theme Editor > product page > Add block > Apps > BB bundle selector. Select the published bundle products in the app block. Test changing offers and variants, personalization, stock and cart.
8. `npm test` runs input validation tests; `npm run typecheck` and `npm run build` check the project.

## Hosting when ready (Render)
- Push the source to your private Git repository; don't include secrets, node_modules or development database files.
- Create Render Blueprint from render.yaml. This creates a paid web service and PostgreSQL database; verify the plan prices before confirming.
- Set SHOPIFY_API_KEY and SHOPIFY_API_SECRET from your production app in the host's secret settings; set SHOPIFY_APP_URL to the Render HTTPS URL.
- In Shopify app configuration use the same URL and registered auth callback; deploy configuration and theme extension with `shopify app deploy`. The Shopify CLI deploys extensions and configuration, **not** the Node web app.
- Run database backups and monitoring; configure recovery procedures. Never use a demo database for production.

## Pricing integration and release gates — real store verification pending
Proposed US-dollar monthly plans: Starter $5 (5 bundle offers), Growth $12 (25), Pro $24 (practically unlimited). Limits count non-failed created/pending offers; it is not a live publication count.
Configure Shopify App Pricing in the Developer Dashboard with flat-rate item handles starter_plan, growth_plan, pro_plan (verify actual returned item handles). The production server verifies active subscription via Partner API, uses a Shopify-hosted plan selection redirect and enforces bundle creation limits. Set SHOPIFY_PARTNER_ORG_ID, SHOPIFY_PARTNER_API_ACCESS_TOKEN (Manage apps permission), SHOPIFY_APP_GID and SHOPIFY_APP_HANDLE using private host secrets. Development billing bypass is limited to exact authenticated shops listed in BB_DEV_SHOPS while BB_BILLING_MODE=development. All other shops require billing. Set BB_BILLING_MODE=required and remove the allowlist before release. Billing is not activated or store-tested yet.
- Native fixed product bundles only. Shopify permits up to 3 option groups; dynamic independent sizes/colors per two-dog kit and exact per-dog engraving need a validated Cart Transform implementation. This is not included. Quantity two in a fixed bundle is supported only as Shopify's generated combinations allow.
- Product editing/archiving and component updates are handled through the Shopify admin where supported; custom lifecycle UI and operation reconciliation need additional work. No destructive product delete is implemented.
- No app-specific order analytics, automated listing publication, or actual app store approval. Billing integration requires actual Partner configuration and testing.
- Validate Shopify bundle eligibility, inventory across locations, draft/active publication, variant generation limits, zero/negative prices, mixed taxes, multi-currency, localizations, discount interactions, order cancellation/refund, uninstall/reinstall, customer data request and redaction webhooks, and actual Shopify billing before launch.
- Verify app-block render and add to cart on at least Dawn and the merchant theme. Review accessibility and theme app extension validation with CLI.
- Test loss of network during create: CHECK_REQUIRED means inspect the Shopify admin before retrying to avoid duplicate products. Validate pending job recovery and webhook retries.
- Add integration tests against a development store and review security and compliance, privacy policy, terms and support contact; submit only after all tests pass.
- The Shopify template's license is retained in LICENSE.md. This project is not affiliated with Shopify.

## API references
- https://shopify.dev/docs/apps/build/product-merchandising/bundles/add-product-fixed-bundle
- https://shopify.dev/docs/apps/launch/billing/shopify-app-pricing
- https://shopify.dev/docs/apps/launch/deployment/deploy-to-hosting-service
