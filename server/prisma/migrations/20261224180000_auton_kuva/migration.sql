-- Auton kuva (C8). Olemassa olevilla autoilla ei ole kuvaa.
ALTER TABLE "vehicles"
    ADD COLUMN "image_file_name" TEXT,
    ADD COLUMN "image_width" INTEGER,
    ADD COLUMN "image_height" INTEGER,
    ADD COLUMN "image_alt_fi" TEXT,
    ADD COLUMN "image_alt_en" TEXT,
    ADD COLUMN "next_image_number" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_image_file_name_key" ON "vehicles"("image_file_name");
