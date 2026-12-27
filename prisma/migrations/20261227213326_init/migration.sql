-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('BUYER', 'DEALER', 'ADMIN');

-- CreateEnum
CREATE TYPE "DealerTier" AS ENUM ('STANDARD', 'PRIME');

-- CreateEnum
CREATE TYPE "DealerSource" AS ENUM ('FIRMEXPO', 'DEMO', 'MANUAL');

-- CreateEnum
CREATE TYPE "SupplyRange" AS ENUM ('WORLDWIDE', 'SELECTED_REGION');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "InquiryStatus" AS ENUM ('OPEN', 'AWARDED', 'CANCELLED', 'CLOSED');

-- CreateEnum
CREATE TYPE "RecipientStatus" AS ENUM ('NOTIFIED', 'VIEWED', 'QUOTED', 'DECLINED', 'AWARDED', 'NOT_SELECTED');

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('SUBMITTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('INQUIRY_ASSIGNED', 'QUOTE_RECEIVED', 'QUOTE_REVISED', 'QUOTE_DECLINED', 'DEAL_AWARDED', 'DEAL_LOST', 'MESSAGE_RECEIVED', 'REVIEW_RECEIVED');

-- CreateEnum
CREATE TYPE "MessageSenderRole" AS ENUM ('BUYER', 'DEALER');

-- CreateEnum
CREATE TYPE "EmailStatus" AS ENUM ('LOGGED', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" VARCHAR(191) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "passwordHash" VARCHAR(255) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'BUYER',
    "company" VARCHAR(220) NOT NULL DEFAULT '',
    "phone" VARCHAR(80) NOT NULL DEFAULT '',
    "country" VARCHAR(120) NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "dealerId" VARCHAR(191),
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "userId" VARCHAR(191) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" VARCHAR(45),
    "userAgent" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dealers" (
    "id" TEXT NOT NULL,
    "source" "DealerSource" NOT NULL DEFAULT 'DEMO',
    "sourceId" VARCHAR(191),
    "name" VARCHAR(160) NOT NULL,
    "companyName" VARCHAR(220) NOT NULL DEFAULT '',
    "contactName" VARCHAR(160) NOT NULL DEFAULT '',
    "contactRole" VARCHAR(120) NOT NULL DEFAULT '',
    "email" VARCHAR(191) NOT NULL DEFAULT '',
    "phone" VARCHAR(80) NOT NULL DEFAULT '',
    "website" VARCHAR(2048) NOT NULL DEFAULT '',
    "address" VARCHAR(500) NOT NULL DEFAULT '',
    "description" TEXT NOT NULL,
    "brands" JSONB NOT NULL,
    "categories" JSONB NOT NULL,
    "highlights" JSONB NOT NULL,
    "logoUrl" VARCHAR(2048) NOT NULL DEFAULT '',
    "coverImageUrl" VARCHAR(2048) NOT NULL DEFAULT '',
    "supplyRange" "SupplyRange" NOT NULL DEFAULT 'WORLDWIDE',
    "supplyRegions" JSONB,
    "visibility" JSONB,
    "sourceStatus" VARCHAR(20) NOT NULL DEFAULT 'PUBLIC',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "tier" "DealerTier" NOT NULL DEFAULT 'STANDARD',
    "primeSince" TIMESTAMP(3),
    "ratingAvg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ratingCount" INTEGER NOT NULL DEFAULT 0,
    "sourceCreatedAt" TIMESTAMP(3),
    "sourceUpdatedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dealers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "tagline" VARCHAR(200) NOT NULL DEFAULT '',
    "description" TEXT NOT NULL,
    "tags" JSONB NOT NULL,
    "thumbnailUrl" VARCHAR(2048) NOT NULL DEFAULT '',
    "iconUrl" VARCHAR(2048) NOT NULL DEFAULT '',
    "art" VARCHAR(40) NOT NULL DEFAULT 'machinery',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(200) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "category" VARCHAR(120) NOT NULL,
    "categorySlug" VARCHAR(140) NOT NULL,
    "brand" VARCHAR(120) NOT NULL DEFAULT '',
    "shortDescription" VARCHAR(500) NOT NULL DEFAULT '',
    "description" TEXT NOT NULL,
    "specs" JSONB NOT NULL,
    "tags" JSONB NOT NULL,
    "imageUrl" VARCHAR(2048) NOT NULL DEFAULT '',
    "moq" INTEGER NOT NULL DEFAULT 1,
    "unit" VARCHAR(40) NOT NULL DEFAULT 'units',
    "leadTimeDays" INTEGER NOT NULL DEFAULT 14,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "status" "ProductStatus" NOT NULL DEFAULT 'PUBLISHED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inquiries" (
    "id" TEXT NOT NULL,
    "reference" VARCHAR(40) NOT NULL,
    "buyerId" VARCHAR(191) NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "destinationCountry" VARCHAR(120) NOT NULL DEFAULT '',
    "destinationCity" VARCHAR(120) NOT NULL DEFAULT '',
    "requiredBy" TIMESTAMP(3),
    "budget" VARCHAR(160) NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL,
    "status" "InquiryStatus" NOT NULL DEFAULT 'OPEN',
    "awardedQuoteId" VARCHAR(191),
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inquiry_items" (
    "id" TEXT NOT NULL,
    "inquiryId" VARCHAR(191) NOT NULL,
    "productId" VARCHAR(191),
    "productName" VARCHAR(200) NOT NULL,
    "productSlug" VARCHAR(200) NOT NULL,
    "category" VARCHAR(120) NOT NULL DEFAULT '',
    "categorySlug" VARCHAR(140) NOT NULL DEFAULT '',
    "brand" VARCHAR(120) NOT NULL DEFAULT '',
    "quantity" INTEGER NOT NULL,
    "unit" VARCHAR(40) NOT NULL DEFAULT 'units',
    "targetPrice" DOUBLE PRECISION,
    "notes" VARCHAR(500) NOT NULL DEFAULT '',

    CONSTRAINT "inquiry_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inquiry_recipients" (
    "id" TEXT NOT NULL,
    "inquiryId" VARCHAR(191) NOT NULL,
    "dealerId" VARCHAR(191) NOT NULL,
    "status" "RecipientStatus" NOT NULL DEFAULT 'NOTIFIED',
    "matchScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "matchReasons" JSONB,
    "notifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "viewedAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inquiry_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quotes" (
    "id" TEXT NOT NULL,
    "reference" VARCHAR(40) NOT NULL,
    "inquiryId" VARCHAR(191) NOT NULL,
    "dealerId" VARCHAR(191) NOT NULL,
    "currency" VARCHAR(8) NOT NULL DEFAULT 'USD',
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "leadTimeDays" INTEGER NOT NULL,
    "validUntil" TIMESTAMP(3),
    "paymentTerms" VARCHAR(200) NOT NULL DEFAULT '',
    "deliveryTerms" VARCHAR(120) NOT NULL DEFAULT '',
    "warrantyMonths" INTEGER,
    "message" TEXT NOT NULL,
    "status" "QuoteStatus" NOT NULL DEFAULT 'SUBMITTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_items" (
    "id" TEXT NOT NULL,
    "quoteId" VARCHAR(191) NOT NULL,
    "inquiryItemId" VARCHAR(191) NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "quantity" INTEGER NOT NULL,
    "lineTotal" DOUBLE PRECISION NOT NULL,
    "availability" VARCHAR(80) NOT NULL DEFAULT 'In stock',
    "condition" VARCHAR(40) NOT NULL DEFAULT 'NEW',
    "remark" VARCHAR(500) NOT NULL DEFAULT '',

    CONSTRAINT "quote_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dealer_reviews" (
    "id" TEXT NOT NULL,
    "dealerId" VARCHAR(191) NOT NULL,
    "buyerId" VARCHAR(191) NOT NULL,
    "inquiryId" VARCHAR(191),
    "rating" INTEGER NOT NULL,
    "title" VARCHAR(160) NOT NULL DEFAULT '',
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dealer_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" TEXT NOT NULL,
    "inquiryId" VARCHAR(191) NOT NULL,
    "dealerId" VARCHAR(191) NOT NULL,
    "senderRole" "MessageSenderRole" NOT NULL,
    "senderUserId" VARCHAR(191) NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" VARCHAR(191),
    "dealerId" VARCHAR(191),
    "type" "NotificationType" NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "body" TEXT NOT NULL,
    "link" VARCHAR(300) NOT NULL DEFAULT '',
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_logs" (
    "id" TEXT NOT NULL,
    "toEmail" VARCHAR(191) NOT NULL,
    "toName" VARCHAR(160) NOT NULL DEFAULT '',
    "subject" VARCHAR(240) NOT NULL,
    "body" TEXT NOT NULL,
    "kind" VARCHAR(60) NOT NULL,
    "status" "EmailStatus" NOT NULL DEFAULT 'LOGGED',
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "email_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_logs" (
    "id" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "status" VARCHAR(20) NOT NULL,
    "source" VARCHAR(40) NOT NULL DEFAULT 'FIRMEXPO',
    "total" INTEGER NOT NULL DEFAULT 0,
    "created" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "deactivated" INTEGER NOT NULL DEFAULT 0,
    "skipped" INTEGER NOT NULL DEFAULT 0,
    "message" TEXT NOT NULL,
    "triggeredBy" VARCHAR(40) NOT NULL DEFAULT 'manual',

    CONSTRAINT "sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_dealerId_key" ON "users"("dealerId");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_tokenHash_key" ON "sessions"("tokenHash");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE INDEX "sessions_expiresAt_idx" ON "sessions"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "dealers_sourceId_key" ON "dealers"("sourceId");

-- CreateIndex
CREATE INDEX "dealers_isActive_idx" ON "dealers"("isActive");

-- CreateIndex
CREATE INDEX "dealers_tier_idx" ON "dealers"("tier");

-- CreateIndex
CREATE INDEX "dealers_source_idx" ON "dealers"("source");

-- CreateIndex
CREATE INDEX "dealers_name_idx" ON "dealers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_isActive_idx" ON "categories"("isActive");

-- CreateIndex
CREATE INDEX "categories_sortOrder_idx" ON "categories"("sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_categorySlug_idx" ON "products"("categorySlug");

-- CreateIndex
CREATE INDEX "products_status_idx" ON "products"("status");

-- CreateIndex
CREATE INDEX "products_featured_idx" ON "products"("featured");

-- CreateIndex
CREATE INDEX "products_brand_idx" ON "products"("brand");

-- CreateIndex
CREATE UNIQUE INDEX "inquiries_reference_key" ON "inquiries"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "inquiries_awardedQuoteId_key" ON "inquiries"("awardedQuoteId");

-- CreateIndex
CREATE INDEX "inquiries_buyerId_idx" ON "inquiries"("buyerId");

-- CreateIndex
CREATE INDEX "inquiries_status_idx" ON "inquiries"("status");

-- CreateIndex
CREATE INDEX "inquiries_createdAt_idx" ON "inquiries"("createdAt");

-- CreateIndex
CREATE INDEX "inquiry_items_inquiryId_idx" ON "inquiry_items"("inquiryId");

-- CreateIndex
CREATE INDEX "inquiry_items_productId_idx" ON "inquiry_items"("productId");

-- CreateIndex
CREATE INDEX "inquiry_recipients_dealerId_status_idx" ON "inquiry_recipients"("dealerId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "inquiry_recipients_inquiryId_dealerId_key" ON "inquiry_recipients"("inquiryId", "dealerId");

-- CreateIndex
CREATE UNIQUE INDEX "quotes_reference_key" ON "quotes"("reference");

-- CreateIndex
CREATE INDEX "quotes_dealerId_idx" ON "quotes"("dealerId");

-- CreateIndex
CREATE INDEX "quotes_status_idx" ON "quotes"("status");

-- CreateIndex
CREATE UNIQUE INDEX "quotes_inquiryId_dealerId_key" ON "quotes"("inquiryId", "dealerId");

-- CreateIndex
CREATE INDEX "quote_items_inquiryItemId_idx" ON "quote_items"("inquiryItemId");

-- CreateIndex
CREATE UNIQUE INDEX "quote_items_quoteId_inquiryItemId_key" ON "quote_items"("quoteId", "inquiryItemId");

-- CreateIndex
CREATE INDEX "dealer_reviews_dealerId_createdAt_idx" ON "dealer_reviews"("dealerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "dealer_reviews_inquiryId_dealerId_key" ON "dealer_reviews"("inquiryId", "dealerId");

-- CreateIndex
CREATE INDEX "messages_inquiryId_dealerId_createdAt_idx" ON "messages"("inquiryId", "dealerId", "createdAt");

-- CreateIndex
CREATE INDEX "messages_senderUserId_idx" ON "messages"("senderUserId");

-- CreateIndex
CREATE INDEX "notifications_userId_readAt_idx" ON "notifications"("userId", "readAt");

-- CreateIndex
CREATE INDEX "notifications_dealerId_readAt_idx" ON "notifications"("dealerId", "readAt");

-- CreateIndex
CREATE INDEX "email_logs_createdAt_idx" ON "email_logs"("createdAt");

-- CreateIndex
CREATE INDEX "email_logs_kind_idx" ON "email_logs"("kind");

-- CreateIndex
CREATE INDEX "sync_logs_startedAt_idx" ON "sync_logs"("startedAt");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "dealers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_awardedQuoteId_fkey" FOREIGN KEY ("awardedQuoteId") REFERENCES "quotes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiry_items" ADD CONSTRAINT "inquiry_items_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiry_items" ADD CONSTRAINT "inquiry_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiry_recipients" ADD CONSTRAINT "inquiry_recipients_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiry_recipients" ADD CONSTRAINT "inquiry_recipients_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "dealers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "dealers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_inquiryItemId_fkey" FOREIGN KEY ("inquiryItemId") REFERENCES "inquiry_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_reviews" ADD CONSTRAINT "dealer_reviews_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "dealers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_reviews" ADD CONSTRAINT "dealer_reviews_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_reviews" ADD CONSTRAINT "dealer_reviews_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "inquiries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "dealers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_senderUserId_fkey" FOREIGN KEY ("senderUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "dealers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
