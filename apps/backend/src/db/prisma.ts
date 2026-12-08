import { PrismaClient } from '@prisma/client';

export async function connectDatabase(databaseUrl: string | undefined) {
  if (!databaseUrl) throw new Error('Set DATABASE_URL before starting Dev Labs.');

  const db = new PrismaClient({ datasourceUrl: databaseUrl });
  await db.$connect();
  return db;
}
