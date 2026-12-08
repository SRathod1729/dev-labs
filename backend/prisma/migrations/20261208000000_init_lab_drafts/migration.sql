BEGIN;

CREATE TABLE IF NOT EXISTS "lab_drafts" (
    "owner" TEXT NOT NULL,
    "lab" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "document" JSONB NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lab_drafts_pkey" PRIMARY KEY ("owner", "lab")
);

-- Bring tables created by older Dev Labs versions up to the baseline.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'lab_drafts'
          AND column_name = 'owner' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE "lab_drafts" ALTER COLUMN "owner" TYPE TEXT USING "owner"::text;
    END IF;
END $$;

ALTER TABLE "lab_drafts"
    ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

COMMIT;
