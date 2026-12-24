import { serve } from '@hono/node-server';
import { app } from './app.ts';
import { migrate, pool } from './db.ts';
import { env } from './env.ts';
import { log } from './log.ts';
import { reportCrashes } from './problems.ts';
import { stopQueue } from './queue.ts';

reportCrashes('api');
await migrate();
const server = serve({ fetch: app.fetch, port: env.PORT }, (i) => log('info', 'listening', { port: i.port }));
for (const sig of ['SIGTERM', 'SIGINT'] as const)
  process.once(sig, () => {
    server.close(async () => {
      await stopQueue().catch(() => {});
      await pool.end();
      process.exit(0);
    });
  });
