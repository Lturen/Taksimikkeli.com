-- CreateEnum
CREATE TYPE "RideOrderStatus" AS ENUM ('New', 'Accepted', 'Rejected');

-- CreateTable
CREATE TABLE "ride_orders" (
    "id" UUID NOT NULL,
    "status" "RideOrderStatus" NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "pickup_address" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "pickup_time" TIMESTAMPTZ(3) NOT NULL,
    "passengers" INTEGER NOT NULL,
    "requested_vehicle_id" UUID,
    "details" TEXT,
    "language" "Language" NOT NULL,
    "ip_address" TEXT NOT NULL,
    "device" TEXT NOT NULL,
    "consent_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "decided_by_id" UUID,
    "decided_at" TIMESTAMPTZ(3),
    "message" TEXT,
    "response_sent_at" TIMESTAMPTZ(3),

    CONSTRAINT "ride_orders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ride_orders_ip_address_created_at_idx" ON "ride_orders"("ip_address", "created_at");

-- CreateIndex
CREATE INDEX "ride_orders_created_at_idx" ON "ride_orders"("created_at");

-- AddForeignKey
ALTER TABLE "ride_orders" ADD CONSTRAINT "ride_orders_requested_vehicle_id_fkey" FOREIGN KEY ("requested_vehicle_id") REFERENCES "vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ride_orders" ADD CONSTRAINT "ride_orders_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

