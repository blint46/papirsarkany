-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_paymentMode_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_shippingMode_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_status_fkey";

-- AlterTable
ALTER TABLE "Order" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "OrderItem" ALTER COLUMN "productName" DROP DEFAULT,
ALTER COLUMN "unitPrice" DROP DEFAULT,
ALTER COLUMN "lineTotal" DROP DEFAULT;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_status_fkey" FOREIGN KEY ("status") REFERENCES "OrderStatus"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_shippingMode_fkey" FOREIGN KEY ("shippingMode") REFERENCES "ShippingMode"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_paymentMode_fkey" FOREIGN KEY ("paymentMode") REFERENCES "PaymentMode"("name") ON DELETE RESTRICT ON UPDATE CASCADE;
