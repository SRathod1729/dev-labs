ALTER TABLE "code_runs" ADD COLUMN "mode" TEXT NOT NULL DEFAULT 'program';
ALTER TABLE "code_runs" ADD COLUMN "report" JSONB;
