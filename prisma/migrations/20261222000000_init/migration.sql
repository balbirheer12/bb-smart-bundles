CREATE TABLE "Session" (
  "id" TEXT PRIMARY KEY, "shop" TEXT NOT NULL, "state" TEXT NOT NULL,
  "isOnline" BOOLEAN NOT NULL DEFAULT false, "scope" TEXT, "expires" TIMESTAMP(3),
  "accessToken" TEXT NOT NULL, "userId" BIGINT, "firstName" TEXT, "lastName" TEXT,
  "email" TEXT, "accountOwner" BOOLEAN NOT NULL DEFAULT false, "locale" TEXT,
  "collaborator" BOOLEAN DEFAULT false, "emailVerified" BOOLEAN DEFAULT false,
  "refreshToken" TEXT, "refreshTokenExpires" TIMESTAMP(3)
);
CREATE TABLE "Bundle" (
  "id" TEXT PRIMARY KEY, "shop" TEXT NOT NULL, "title" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '', "badge" TEXT NOT NULL DEFAULT '',
  "price" TEXT NOT NULL, "compareAt" TEXT, "components" JSONB NOT NULL,
  "operationId" TEXT, "productId" TEXT, "status" TEXT NOT NULL DEFAULT 'CREATING',
  "error" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "Bundle_shop_createdAt_idx" ON "Bundle"("shop","createdAt");
CREATE UNIQUE INDEX "Bundle_shop_productId_key" ON "Bundle"("shop","productId");
