-- CreateTable
CREATE TABLE "transfer_public_documents" (
    "id" TEXT NOT NULL,
    "transferId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "revokedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transfer_public_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "transfer_public_documents_transferId_key" ON "transfer_public_documents"("transferId");

-- CreateIndex
CREATE UNIQUE INDEX "transfer_public_documents_token_key" ON "transfer_public_documents"("token");

-- CreateIndex
CREATE INDEX "transfer_public_documents_token_idx" ON "transfer_public_documents"("token");

-- CreateIndex
CREATE INDEX "transfer_public_documents_transferId_idx" ON "transfer_public_documents"("transferId");

-- CreateIndex
CREATE INDEX "transfer_public_documents_revokedAt_idx" ON "transfer_public_documents"("revokedAt");

-- AddForeignKey
ALTER TABLE "transfer_public_documents" ADD CONSTRAINT "transfer_public_documents_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "AssetTransfer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_public_documents" ADD CONSTRAINT "transfer_public_documents_revokedByUserId_fkey" FOREIGN KEY ("revokedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
