#!/usr/bin/env node
/**
 * Aplica migraciones de supabase/migrations/ en orden.
 * Secretos solo desde .env.local. No imprime passwords.
 */
import { readdirSync, readFileSync } from "node:fs";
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

const migrationsDir = join(process.cwd(), "supabase", "migrations");
const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.error("No hay archivos .sql en supabase/migrations/");
  process.exit(1);
}

console.log("Proyecto:", process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log(`Migraciones encontradas: ${files.length}`);
console.log("Probando conexión a Postgres…");

async function connectFirstWorking() {
  let lastErr = null;
  for (const connectionString of candidates) {
    const host = connectionString.replace(/:[^:@/]+@/, ":****@").split("@")[1] ?? "(host)";
    const client = new pg.Client({
      connectionString,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
    });
    try {
      await client.connect();
      console.log("Conectado vía:", host);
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
  console.error("No se pudo conectar a Postgres.");
  console.error(err.message || err);
  console.error(`
El aviso de "Reset database password" en Supabase NO es un error: siempre se muestra.
Tu password en .env.local está cargada.

Si sigue fallando:
1. Settings → Database → Connect / Connection string
2. Copiá la URI (Session pooler)
3. Reemplazá [YOUR-PASSWORD] con tu password
4. En .env.local agregá:
   DATABASE_URL="esa_uri_completa"
5. Volvé a correr: npm run db:push
`);
  process.exit(1);
}

try {
  await client.query(`
    create table if not exists public.schema_migrations (
      id text primary key,
      applied_at timestamptz not null default now()
    );
  `);

  for (const file of files) {
    const { rows } = await client.query(
      "select 1 from public.schema_migrations where id = $1",
      [file],
    );
    if (rows.length > 0) {
      console.log(`✓ ya aplicada: ${file}`);
      continue;
    }

    console.log(`→ aplicando: ${file}`);
    const sql = readFileSync(join(migrationsDir, file), "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into public.schema_migrations (id) values ($1)", [file]);
      await client.query("commit");
      console.log(`✓ ok: ${file}`);
    } catch (err) {
      await client.query("rollback");
      console.error(`✗ falló: ${file}`);
      console.error(err.message || err);
      process.exit(1);
    }
  }

  console.log("Listo.");
} finally {
  await client.end().catch(() => {});
}
