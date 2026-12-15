-- DropIndex
DROP INDEX "Neighborhood_city_name_key";

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "Neighborhood";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "Area" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "osmId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "regional" TEXT,
    "boundary" TEXT NOT NULL,
    "south" REAL NOT NULL,
    "west" REAL NOT NULL,
    "north" REAL NOT NULL,
    "east" REAL NOT NULL
);

-- CreateTable
CREATE TABLE "PlaceArea" (
    "placeId" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,

    PRIMARY KEY ("placeId", "areaId"),
    CONSTRAINT "PlaceArea_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PlaceArea_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StreetArea" (
    "streetId" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,

    PRIMARY KEY ("streetId", "areaId"),
    CONSTRAINT "StreetArea_streetId_fkey" FOREIGN KEY ("streetId") REFERENCES "Street" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StreetArea_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "startsAt" DATETIME NOT NULL,
    "location" TEXT,
    "placeId" TEXT,
    "sourceUrl" TEXT,
    "areaId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Event_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Event_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Event" ("createdAt", "description", "id", "location", "placeId", "sourceUrl", "startsAt", "title") SELECT "createdAt", "description", "id", "location", "placeId", "sourceUrl", "startsAt", "title" FROM "Event";
DROP TABLE "Event";
ALTER TABLE "new_Event" RENAME TO "Event";
CREATE TABLE "new_Place" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "osmId" TEXT,
    "latitude" REAL NOT NULL,
    "longitude" REAL NOT NULL,
    "searchText" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Place" ("address", "category", "createdAt", "description", "id", "latitude", "longitude", "name", "osmId", "phone", "updatedAt", "whatsapp") SELECT "address", "category", "createdAt", "description", "id", "latitude", "longitude", "name", "osmId", "phone", "updatedAt", "whatsapp" FROM "Place";
DROP TABLE "Place";
ALTER TABLE "new_Place" RENAME TO "Place";
CREATE UNIQUE INDEX "Place_osmId_key" ON "Place"("osmId");
CREATE INDEX "Place_latitude_longitude_idx" ON "Place"("latitude", "longitude");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Area_osmId_key" ON "Area"("osmId");

-- CreateIndex
CREATE UNIQUE INDEX "Area_slug_key" ON "Area"("slug");

-- CreateIndex
CREATE INDEX "PlaceArea_areaId_idx" ON "PlaceArea"("areaId");

-- CreateIndex
CREATE INDEX "StreetArea_areaId_idx" ON "StreetArea"("areaId");

