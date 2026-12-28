import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import * as schema from "@/db/schema";

export type Db = NodePgDatabase<typeof schema>;

/**
 * A connected client. Once it's ended, the socket's read loop fails with "This socket has been
 * closed", which pg re-emits as an 'error' event; with no listener that was an unhandled rejection
 * after every query, logged with its stack trace (hundreds a smoke run, enough to stall wrangler).
 * Errors before end() are still logged, and still reach the query that was running.
 */
export async function connectClient(connectionString: string): Promise<{ client: Client; end: () => Promise<void> }> {
  const client = new Client({ connectionString });
  let ended = false;
  client.on("error", (error) => {
    if (!ended) console.error("Database connection error:", error);
  });
  await client.connect();
  return {
    client,
    end: () => {
      ended = true;
      return client.end();
    },
  };
}

// Hyperdrive pools connections on Cloudflare's side, so each request opens its own client.
export async function withDb<T>(fn: (client: Client) => Promise<T>): Promise<T> {
  const { env, ctx } = await getCloudflareContext({ async: true });
  const { client, end } = await connectClient(env.HYPERDRIVE.connectionString);
  try {
    return await fn(client);
  } finally {
    ctx.waitUntil(end());
  }
}

export function withDrizzle<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  return withDb((client) => fn(drizzle(client, { schema })));
}
