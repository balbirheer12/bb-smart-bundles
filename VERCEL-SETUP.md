# BB Smart Bundles — Vercel development-store setup
This source package supports Vercel server-rendered React Router functions and PostgreSQL. It is a testing candidate, not an approved Shopify App Store release. Follow the steps in order. This setup expects a separate app/project/database for development testing.

## 1. Prepare GitHub
- Extract the ZIP. Open the BB-Smart-Bundles folder in VS Code or a terminal.
- Create a new **private** GitHub repository named bb-smart-bundles (empty, no README).
- Run these commands in the extracted folder, replacing YOUR_USERNAME:
  ```bash
  git init
  git add .
  git commit -m "BB Smart Bundles development app"
  git branch -M main
  git remote add origin https://github.com/YOUR_USERNAME/bb-smart-bundles.git
  git push -u origin main
  ```
- Do not commit .env, tokens, passwords, or Shopify credentials; .gitignore excludes them.

## 2. Create a Neon PostgreSQL test database
- In Vercel, open Storage/Marketplace and choose Neon Postgres, or create a database directly at neon.tech.
- Choose a separate project/branch for this test app. Keep the connection strings private.
- Save the pooled connection string as DATABASE_URL in Vercel. It typically has a -pooler hostname; retain the SSL parameters provided by Neon.
- Obtain a direct (non-pooler) connection string for the migration. On your computer, copy .env.example to .env, set DATABASE_URL in that local .env to the direct connection string, and run:
  ```bash
  npm ci
  npm run db:migrate
  ```
  This creates Session and Bundle tables. The project uses Prisma 6. It does not run database migrations automatically on every preview deploy.
- If Prisma engine download fails, check your internet/firewall and Node version; retry on a standard machine. Do not deploy without successful migrations.

## 3. Create/link the Shopify development app
- Open https://dev.shopify.com/dashboard/ in your own Partner organization.
- Create a separate public-distribution app for development or use an existing test app (do not submit for review yet). Use a development store owned by you.
- Get the client ID and secret in the app settings. Never post the secret in chat or GitHub.
- Install latest Shopify CLI: `npm install -g @shopify/cli@latest`.
- In the extracted folder run `shopify app config link`. Select the exact test app. Keep the existing read_products and write_products scopes and webhook subscriptions from the included shopify.app.toml. Confirm you did not accidentally link the live app.

## 4. Import into Vercel
- Vercel dashboard > Add New > Project > Import your private GitHub repository. Select the React Router framework, root directory of the extracted project, Node 22.x (22.20+) or supported 24.x. Install command npm ci; build command npm run build:vercel. The included vercel.json and React Router preset configure SSR. Leave output directory automatic.
- Before deploying, set these server-only environment variables in the Vercel project for the appropriate deployment environment:

| Variable | Value |
|---|---|
| DATABASE_URL | Neon pooled PostgreSQL URL |
| SHOPIFY_API_KEY | Shopify test app client ID |
| SHOPIFY_API_SECRET | Shopify test app secret |
| SHOPIFY_APP_URL | Stable public project URL, e.g. https://bb-smart-bundles.vercel.app (actual domain assigned by Vercel) |
| SCOPES | read_products,write_products |
| BB_BILLING_MODE | development |
| BB_DEV_SHOPS | your exact dev-store.myshopify.com domain |

Use the stable Vercel production alias for this **test-only project**; if the first deployment assigns a different URL, update SHOPIFY_APP_URL and redeploy. Do not use changing Preview URLs as the app URL. The environment variable name must not have a VITE_ prefix (these are secrets).

The allowlist operates on the authenticated shop session, not a query parameter. Only exact shop domains in BB_DEV_SHOPS bypass billing when mode is development. A non-allowlisted merchant must have a verified subscription. Set BB_BILLING_MODE=required and remove BB_DEV_SHOPS before release. Live billing then also needs the Partner API variables in .env.example. Do not open public distribution until the remaining release gates are satisfied.

- Deployment Protection: Shopify's embedded app and webhooks must be able to access the deployment URL without Vercel sign-in. Use an accessible stable production alias; retain protection for preview deployments. Shopify session authentication and webhook HMAC verification must still remain enabled. Test that /health responds with HTTP 200; this is only a liveness check, not confirmation of database/access permissions.

## 5. Point Shopify to the Vercel URL
- In the linked shopify.app.toml, replace the placeholder application_url with the exact stable URL; set redirect_urls to that URL followed by /auth/callback. Turn automatically_update_urls_on_dev off if you want CLI dev sessions not to replace your hosted URLs.
- In the Shopify Developer Dashboard verify the same app URL and allowed redirect URL. Required webhook routes are /webhooks/app/uninstalled, /webhooks/app/scopes_update and /webhooks/privacy.
- Run `shopify app deploy` to release the app configuration and Theme App Extension to **the test app only**. This does not deploy the web backend (Vercel handles it).
- Install the test app on your development store, open it through Apps in Shopify Admin, create a test bundle and refresh its status. Activate and publish parent product to Online Store manually; add BB bundle selector in Theme Editor and choose your published bundles.

## 6. Before production release
- Check session auth, DB, native bundle creation, stock, checkout, discounts, refunds, webhook handling, billing plans, scope updates and uninstall/reinstall in the dev store.
- The advanced two-dog independent variant and per-dog engraving setup is still pending (Cart Transform).
- Vercel Hobby is for personal/non-commercial usage only; commercial app development/operation requires an eligible commercial plan. Check pricing and terms before using any paid service.
- In production use an independent database, configure real Shopify App Pricing plans ($5/$12/$24), production hostname and secrets, disable the dev allowlist and complete the Shopify App Store review checklist.

## Reference
- https://vercel.com/docs/frameworks/frontend/react-router
- https://www.prisma.io/docs/orm/v6/prisma-client/deployment/serverless/deploy-to-vercel
- https://vercel.com/docs/postgres
- https://shopify.dev/docs/apps/launch/deployment/deploy-to-hosting-service
