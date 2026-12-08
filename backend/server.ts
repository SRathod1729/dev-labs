import { createApp } from './src/app.ts';
import { config } from './src/config.ts';
import { connectDatabase } from './src/db/prisma.ts';
import { createDraftRepository } from './src/drafts/repository.ts';

const db = await connectDatabase(config.databaseUrl);
const app = createApp(createDraftRepository(db), config.clerk);
app.listen(config.port, '127.0.0.1', () => console.log('Lab API ready'));
