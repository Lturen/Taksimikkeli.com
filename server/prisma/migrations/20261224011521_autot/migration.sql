-- CreateEnum
CREATE TYPE "VehicleStatus" AS ENUM ('InUse', 'InService');

-- CreateTable
CREATE TABLE "vehicles" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "registration_number" TEXT NOT NULL,
    "taxi_number" TEXT NOT NULL,
    "seats" INTEGER NOT NULL,
    "status" "VehicleStatus" NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

-- Käsin kirjoitettu: numerot ovat uniikkeja vain autoissa, joita ei ole poistettu (C3, A45).
CREATE UNIQUE INDEX "vehicles_registration_number_active_key" ON "vehicles"("registration_number") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "vehicles_taxi_number_active_key" ON "vehicles"("taxi_number") WHERE "deleted_at" IS NULL;
