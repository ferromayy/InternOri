type SupabaseLikeError = { message?: string; code?: string; hint?: string } | null;

export function isMissingSupabaseTable(
  error: SupabaseLikeError,
  table: string,
): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = error.message ?? "";
  return msg.includes(table) || msg.includes("schema cache");
}

export function formatSupabaseError(
  error: SupabaseLikeError,
  options?: { missingTableHint?: string },
): { error: string; hint?: string } {
  const message = error?.message ?? "Error desconocido";

  if (
    message.includes("fetch failed") ||
    message.includes("ENOTFOUND") ||
    message.includes("getaddrinfo") ||
    message.includes("Could not resolve host")
  ) {
    return {
      error: "No se pudo conectar con Supabase.",
      hint:
        "Revisá .env.local: NEXT_PUBLIC_SUPABASE_URL debe ser la URL del proyecto activo (Dashboard → Settings → API). Si el proyecto está pausado, usá «Resume project». Reiniciá npm run dev después de cambiar el .env.",
    };
  }

  const missing =
    error?.code === "42P01" ||
    message.includes("does not exist") ||
    (options?.missingTableHint && message.includes("v2_"));

  if (missing && options?.missingTableHint) {
    return { error: message, hint: options.missingTableHint };
  }

  return { error: message, hint: error?.hint };
}
