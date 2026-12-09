const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const secretKey = process.env.CLERK_SECRET_KEY;
const allowedOrigins = (process.env.CLERK_AUTHORIZED_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',').map(value => value.trim()).filter(Boolean);

const production = process.env.NODE_ENV === 'production' || process.argv.includes('--production');
if (production && (!publishableKey || !secretKey || !allowedOrigins.length)) {
  throw new Error('Production requires Clerk keys and at least one authorized origin.');
}

export const config = {
  port: Number(process.env.LAB_API_PORT ?? 4101),
  databaseUrl: process.env.DATABASE_URL,
  clerk: publishableKey && secretKey
    ? { publishableKey, secretKey, authorizedParties: allowedOrigins }
    : undefined,
};
