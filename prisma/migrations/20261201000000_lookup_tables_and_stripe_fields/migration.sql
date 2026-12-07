-- Replace the three Postgres enums with lookup tables.
-- Convert enum columns to text first, then drop the enum types before creating
-- lookup tables with the same names (Postgres types and tables share a namespace).
ALTER TABLE "Order" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "Order" ALTER COLUMN "shippingMode" TYPE TEXT USING "shippingMode"::text;
ALTER TABLE "Order" ALTER COLUMN "paymentMode" TYPE TEXT USING "paymentMode"::text;

-- The old enum values were Hungarian labels; store the stable application keys instead.
UPDATE "Order" SET "shippingMode" = CASE "shippingMode"
    WHEN 'Személyes átvétel' THEN 'PersonalPickup'
    WHEN 'Postai szállítás' THEN 'Post'
    WHEN 'Foxpost automatába' THEN 'Foxpost'
    ELSE "shippingMode"
END;

UPDATE "Order" SET "paymentMode" = CASE "paymentMode"
    WHEN 'Átvételkor készpénzel' THEN 'Cash'
    WHEN 'Átvételkor bankártyával' THEN 'Card'
    WHEN 'Előreutalással' THEN 'Transfer'
    ELSE "paymentMode"
END;

DROP TYPE "Status";
DROP TYPE "ShippingMode";
DROP TYPE "PaymentMode";

CREATE TABLE "OrderStatus" (
    "name" TEXT NOT NULL,
    CONSTRAINT "OrderStatus_pkey" PRIMARY KEY ("name")
);

CREATE TABLE "ShippingMode" (
    "name" TEXT NOT NULL,
    CONSTRAINT "ShippingMode_pkey" PRIMARY KEY ("name")
);

CREATE TABLE "PaymentMode" (
    "name" TEXT NOT NULL,
    CONSTRAINT "PaymentMode_pkey" PRIMARY KEY ("name")
);

INSERT INTO "OrderStatus" ("name") VALUES ('Pending'), ('Paid'), ('InvoiceFailed'), ('Invoiced'), ('Canceled'), ('Fullfilled');
INSERT INTO "ShippingMode" ("name") VALUES ('PersonalPickup'), ('Post'), ('Foxpost');
INSERT INTO "PaymentMode" ("name") VALUES ('Cash'), ('Card'), ('Transfer'), ('OnlineCard');

ALTER TABLE "Order" ADD CONSTRAINT "Order_status_fkey" FOREIGN KEY ("status") REFERENCES "OrderStatus"("name") ON UPDATE RESTRICT ON DELETE RESTRICT;
ALTER TABLE "Order" ADD CONSTRAINT "Order_shippingMode_fkey" FOREIGN KEY ("shippingMode") REFERENCES "ShippingMode"("name") ON UPDATE RESTRICT ON DELETE RESTRICT;
ALTER TABLE "Order" ADD CONSTRAINT "Order_paymentMode_fkey" FOREIGN KEY ("paymentMode") REFERENCES "PaymentMode"("name") ON UPDATE RESTRICT ON DELETE RESTRICT;

-- Order and item snapshots.
ALTER TABLE "Order"
    ADD COLUMN "updatedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN "isCompany" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "companyName" TEXT,
    ADD COLUMN "taxId" TEXT,
    ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'HUF',
    ADD COLUMN "vatRate" INTEGER NOT NULL DEFAULT 27,
    ADD COLUMN "subtotal" INTEGER,
    ADD COLUMN "shippingFee" INTEGER,
    ADD COLUMN "billingFee" INTEGER,
    ADD COLUMN "totalPrice" INTEGER,
    ADD COLUMN "foxpostOperatorId" TEXT,
    ADD COLUMN "stripeSessionId" TEXT,
    ADD COLUMN "invoiceNumber" TEXT,
    ADD COLUMN "invoiceAttempts" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "invoiceError" TEXT,
    ADD COLUMN "fulfilledAt" TIMESTAMP(6);

CREATE UNIQUE INDEX "Order_stripeSessionId_key" ON "Order"("stripeSessionId");

ALTER TABLE "OrderItem"
    ADD COLUMN "productName" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "variant" TEXT,
    ADD COLUMN "unitPrice" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "vatRate" INTEGER NOT NULL DEFAULT 27,
    ADD COLUMN "lineTotal" INTEGER NOT NULL DEFAULT 0;
