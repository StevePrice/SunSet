// Scoring Worker. Consumes {entryId} messages the web app queues when a sunset is saved, scores
// the photo and writes the result to entry_scores. Retries transient failures; after the last
// attempt the score is marked failed so the app can offer "Try again".
import { entries, entryScores } from "@sunset/db/schema";
import * as schema from "@sunset/db/schema";
import { refreshLevel } from "@sunset/db/levels";
import { photoKey } from "@sunset/db/photos";
import { parseCutoffs, SCORER_VERSION, skyLevel } from "@sunset/scoring";
import { and, eq, sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { SceneRefusedError, type ProviderName } from "./providers";
import { scorePhoto } from "./score";

export type ScoringMessage = { entryId: string; scorerVersion?: string; force?: boolean };

const MAX_ATTEMPTS = 3;
type Db = NodePgDatabase<typeof schema>;

function provider(env: Env): ProviderName {
  const configured = env.VISION_PROVIDER as string;
  return configured === "gemma" || configured === "gemma-fast" ? configured : "anthropic";
}

async function saveScore(db: Db, entryId: string, version: string, values: Partial<typeof entryScores.$inferInsert>) {
  await db
    .insert(entryScores)
    .values({ entryId, scorerVersion: version, ...values })
    .onConflictDoUpdate({ target: [entryScores.entryId, entryScores.scorerVersion], set: values });
}

async function handle(env: Env, db: Db, message: Message<ScoringMessage>): Promise<void> {
  const { entryId, force } = message.body;
  const version = message.body.scorerVersion ?? SCORER_VERSION;
  const [entry] = await db
    .select({ userId: entries.userId, skyMoment: entries.skyMoment })
    .from(entries)
    .where(eq(entries.id, entryId));
  if (!entry) return message.ack(); // deleted before it was scored

  const [existing] = await db
    .select({ status: entryScores.status })
    .from(entryScores)
    .where(and(eq(entryScores.entryId, entryId), eq(entryScores.scorerVersion, version)));
  if (!force && (existing?.status === "done" || existing?.status === "not_sunset")) return message.ack();

  try {
    const display = await env.PHOTOS.get(photoKey(entry.userId, entryId, "display"));
    if (!display) {
      await saveScore(db, entryId, version, { status: "failed", error: "Photo not found.", attempts: message.attempts });
      return message.ack();
    }
    const thumb = async () => (await env.PHOTOS.get(photoKey(entry.userId, entryId, "thumb")))!.arrayBuffer();
    const moment = entry.skyMoment === "sunrise" ? "sunrise" : "sunset";
    const result = await scorePhoto(env, provider(env), await display.arrayBuffer(), thumb, moment);
    await saveScore(db, entryId, version, {
      status: result.status,
      ...(result.status === "done"
        ? {
            palette: result.scores.palette,
            reach: result.scores.reach,
            setting: result.scores.setting,
            wow: result.scores.wow,
            composite: result.scores.composite,
            displayScore: result.scores.displayScore,
          }
        : {}),
      details: result.details,
      attempts: message.attempts,
      error: null,
      scoredAt: new Date(),
    });
    // The people check goes on the entry (Journal filter, analytics), but only from the current
    // scorer, so re-running an old version for comparison never overwrites it.
    if (version === SCORER_VERSION) {
      const people = result.details.scene.people;
      await db
        .update(entries)
        .set({
          hasPeople: people.present,
          peopleCount: Math.max(0, Math.min(10, people.count)),
          photoClues: result.details.scene.photo_clues.trim().slice(0, 200) || null,
          // Rarity levels: the sky level is set once, at the first score, and never changes
          // (a re-score keeps it), so a sunset's level never drops.
          ...(result.status === "done" && {
            skyAverage: sql`COALESCE(${entries.skyAverage}, ${result.scores.composite})`,
            skyLevel: sql`COALESCE(${entries.skyLevel}, ${skyLevel(result.scores.composite, parseCutoffs(env.LEVEL_CUTOFFS))})`,
          }),
        })
        .where(eq(entries.id, entryId));
      if (result.status === "done") await refreshLevel(db, entryId);
    }
    message.ack();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Scoring ${entryId} failed (attempt ${message.attempts}):`, reason);
    const final = error instanceof SceneRefusedError || message.attempts >= MAX_ATTEMPTS;
    await saveScore(db, entryId, version, {
      status: final ? "failed" : "pending",
      error: reason.slice(0, 500),
      attempts: message.attempts,
    });
    if (final) message.ack();
    else message.retry({ delaySeconds: 10 * message.attempts });
  }
}

export default {
  async queue(batch: MessageBatch<ScoringMessage>, env: Env): Promise<void> {
    const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
    await client.connect();
    try {
      const db = drizzle(client, { schema });
      for (const message of batch.messages) await handle(env, db, message);
    } finally {
      await client.end();
    }
  },

  // Local-only endpoint for the calibration script: POST a JPEG to /dev/score?provider=gemma
  // (add &moment=sunrise for the sunrises in the reference set, PRD 6.11f).
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (env.ENABLE_DEV_ENDPOINT !== "true" || request.method !== "POST" || url.pathname !== "/dev/score") {
      return new Response("Not found", { status: 404 });
    }
    const requested = url.searchParams.get("provider");
    const chosen: ProviderName = requested === "gemma" || requested === "gemma-fast" ? requested : "anthropic";
    try {
      const moment = url.searchParams.get("moment") === "sunrise" ? "sunrise" : "sunset";
      return Response.json(await scorePhoto(env, chosen, await request.arrayBuffer(), undefined, moment));
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : String(error) }, { status: 502 });
    }
  },
} satisfies ExportedHandler<Env, ScoringMessage>;
