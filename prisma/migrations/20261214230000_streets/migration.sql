-- CreateTable
CREATE TABLE "Street" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "neighborhood" TEXT NOT NULL,
    "south" REAL NOT NULL,
    "west" REAL NOT NULL,
    "north" REAL NOT NULL,
    "east" REAL NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Street_neighborhood_name_key" ON "Street"("neighborhood", "name");

