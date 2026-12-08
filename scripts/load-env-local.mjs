import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

/** Carga `.env.local` en process.env (no pisa vars ya definidas). */
export function loadEnvLocal(root = process.cwd()) {
  const path = resolve(root, ".env.local");
  if (!existsSync(path)) {
    throw new Error("No existe .env.local. Copiá .env.example y completá los valores.");
  }

  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function projectRefFromUrl(projectUrl) {
  const host = projectUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  // xxx.supabase.co → xxx
  return host.split(".")[0];
}

/**
 * URLs candidatas (directa + poolers comunes).
 * Los proyectos nuevos a veces no tienen DNS en db.<ref>.supabase.co.
 */
export function databaseUrlCandidatesFromEnv() {
  if (process.env.DATABASE_URL?.trim()) {
    return [process.env.DATABASE_URL.trim()];
  }

  const password = process.env.SUPABASE_DB_PASSWORD?.trim();
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!password) {
    throw new Error(
      "Falta SUPABASE_DB_PASSWORD (o DATABASE_URL) en .env.local.\n" +
        "En Supabase: Project Settings → Database → Reset database password.\n" +
        "Elegí una contraseña y guardala SOLO en .env.local (nunca en el chat).",
    );
  }
  if (!projectUrl) {
    throw new Error("Falta NEXT_PUBLIC_SUPABASE_URL en .env.local");
  }

  const ref = projectRefFromUrl(projectUrl);
  const pass = encodeURIComponent(password);
  const regionHint = process.env.SUPABASE_DB_REGION?.trim(); // ej: sa-east-1
  const regions = regionHint
    ? [regionHint]
    : ["sa-east-1", "us-east-1", "us-west-1", "eu-west-1", "eu-central-1", "ap-southeast-1"];

  const urls = [];
  // Directo (a veces no resuelve)
  urls.push(`postgresql://postgres:${pass}@db.${ref}.supabase.co:5432/postgres`);
  for (const region of regions) {
    // Session pooler (usuario postgres.<ref>)
    urls.push(
      `postgresql://postgres.${ref}:${pass}@aws-0-${region}.pooler.supabase.com:5432/postgres`,
    );
    // Transaction pooler
    urls.push(
      `postgresql://postgres.${ref}:${pass}@aws-0-${region}.pooler.supabase.com:6543/postgres`,
    );
  }
  return urls;
}

/** @deprecated usar databaseUrlCandidatesFromEnv + probar conexión */
export function databaseUrlFromEnv() {
  return databaseUrlCandidatesFromEnv()[0];
}
