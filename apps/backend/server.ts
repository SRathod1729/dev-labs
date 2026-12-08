import { getCatalog } from '@dev-labs/shared/content';
import { createApp } from './src/app.ts';
import { config } from './src/config.ts';
import { connectDatabase } from './src/db/prisma.ts';
import { createDraftRepository } from './src/drafts/repository.ts';
import { createRunRepository } from './src/runs/repository.ts';

// Load and check every lab before serving, so broken content fails here, not in a request.
getCatalog();
const db = await connectDatabase(config.databaseUrl);
const app = createApp(db, createDraftRepository(db), createRunRepository(db), config.clerk);
app.listen(config.port, '127.0.0.1', () => console.log('Lab API ready'));
