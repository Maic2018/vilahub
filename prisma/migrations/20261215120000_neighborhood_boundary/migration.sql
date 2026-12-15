-- CreateTable
CREATE TABLE "Neighborhood" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "boundary" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Neighborhood_city_name_key" ON "Neighborhood"("city", "name");

