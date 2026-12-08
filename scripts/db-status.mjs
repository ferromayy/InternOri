#!/usr/bin/env node
import { readdirSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { databaseUrlCandidatesFromEnv, loadEnvLocal } from "./load-env-local.mjs";

loadEnvLocal();

let candidates;
try {
  candidates = databaseUrlCandidatesFromEnv();
} catch (err) {
  console.error(String(err.message || err));
  process.exit(1);
}

const files = readdirSync(join(process.cwd(), "supabase", "migrations"))
  .filter((f) => f.endsWith(".sql"))
  .sort();

async function connectFirstWorking() {
  let lastErr = null;
  for (const connectionString of candidates) {
    const client = new pg.Client({
      connectionString,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
    });
    try {
      await client.connect();
      return client;
    } catch (err) {
      lastErr = err;
      await client.end().catch(() => {});
    }
  }
  throw lastErr ?? new Error("No se pudo conectar");
}

let client;
try {
  client = await connectFirstWorking();
} catch (err) {
  console.error(err.message || err);
  process.exit(1);
}

try {
  await client.query(`
    create table if not exists public.schema_migrations (
      id text primary key,
      applied_at timestamptz not null default now()
    );
  `);
  const { rows } = await client.query(
    "select id, applied_at from public.schema_migrations order by id",
  );
  const applied = new Set(rows.map((r) => r.id));

  console.log("Migraciones locales vs remotas:\n");
  for (const file of files) {
    const mark = applied.has(file) ? "aplicada" : "PENDIENTE";
    console.log(`  [${mark}] ${file}`);
  }
} finally {
  await client.end().catch(() => {});
}
