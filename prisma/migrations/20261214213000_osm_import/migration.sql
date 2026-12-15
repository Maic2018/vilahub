-- AlterTable
ALTER TABLE "Place" ADD COLUMN "osmId" TEXT;
ALTER TABLE "Place" ADD COLUMN "phone" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Place_osmId_key" ON "Place"("osmId");

