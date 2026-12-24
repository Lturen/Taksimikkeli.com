-- CreateTable
CREATE TABLE "shifts" (
    "id" UUID NOT NULL,
    "driver_id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "info" TEXT,
    "created_by_id" UUID NOT NULL,

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shifts_starts_at_idx" ON "shifts"("starts_at");

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Käsin kirjoitettu: sama auto (V2) tai kuljettaja (V3) ei voi olla kahdessa päällekkäisessä
-- vuorossa edes samanaikaisilla pyynnöillä. '[)' = loppuhetki ei kuulu vuoroon (V8).
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_vehicle_no_overlap"
    EXCLUDE USING gist ("vehicle_id" WITH =, tstzrange("starts_at", "ends_at", '[)') WITH &&);
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_driver_no_overlap"
    EXCLUDE USING gist ("driver_id" WITH =, tstzrange("starts_at", "ends_at", '[)') WITH &&);
