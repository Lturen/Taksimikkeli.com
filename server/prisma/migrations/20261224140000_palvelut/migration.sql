-- CreateTable
CREATE TABLE "services" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title_fi" TEXT NOT NULL,
    "title_en" TEXT,
    "description_fi" TEXT NOT NULL,
    "description_en" TEXT,
    "visible" BOOLEAN NOT NULL,
    "image_file_name" TEXT,
    "image_width" INTEGER,
    "image_height" INTEGER,
    "image_alt_fi" TEXT,
    "image_alt_en" TEXT,
    "next_image_number" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "edited_at" TIMESTAMPTZ(3),

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "services_slug_key" ON "services"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "services_image_file_name_key" ON "services"("image_file_name");


-- Suomenkielinen otsikko on uniikki kirjainkoosta välittämättä (P4). Prisman skeema ei osaa tätä.
CREATE UNIQUE INDEX "services_title_fi_key" ON "services"(lower("title_fi"));
