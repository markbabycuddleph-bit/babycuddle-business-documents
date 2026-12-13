-- CreateTable
CREATE TABLE "DocumentSequence" (
    "documentType" "DocumentType" NOT NULL,
    "documentYear" INTEGER NOT NULL,
    "lastNumber" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DocumentSequence_pkey" PRIMARY KEY ("documentType","documentYear")
);
