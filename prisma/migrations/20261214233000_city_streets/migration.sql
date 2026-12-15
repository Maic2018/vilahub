-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Street" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "searchName" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "neighborhood" TEXT,
    "south" REAL NOT NULL,
    "west" REAL NOT NULL,
    "north" REAL NOT NULL,
    "east" REAL NOT NULL
);
-- As ruas vêm só do OSM: o próximo `npm run import:osm` recria a lista (não há dados editados à mão para copiar).
DROP TABLE "Street";
ALTER TABLE "new_Street" RENAME TO "Street";
CREATE INDEX "Street_searchName_idx" ON "Street"("searchName");
CREATE UNIQUE INDEX "Street_city_name_key" ON "Street"("city", "name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

