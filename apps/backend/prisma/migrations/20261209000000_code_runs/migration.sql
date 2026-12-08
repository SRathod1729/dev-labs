CREATE TABLE "code_runs" (
    "id" UUID NOT NULL,
    "owner" TEXT NOT NULL,
    "lab" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "files" JSONB NOT NULL,
    "stdin" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'queued',
    "verdict" TEXT,
    "stdout" TEXT,
    "stderr" TEXT,
    "exit_code" INTEGER,
    "duration_ms" INTEGER,
    "truncated" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMPTZ(6),
    "finished_at" TIMESTAMPTZ(6),
    CONSTRAINT "code_runs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "code_runs_status_created_at_idx" ON "code_runs"("status", "created_at");
CREATE INDEX "code_runs_owner_created_at_idx" ON "code_runs"("owner", "created_at");
