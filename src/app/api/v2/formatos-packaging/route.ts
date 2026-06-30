import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError } from "@/lib/supabase/format-error";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("v2_formato_packaging").select("nombre").order("nombre");

  if (error) {
    const formatted = formatSupabaseError(error, {
      missingTableHint: "Ejecutá supabase/migrations/027_v2_formato_packaging.sql en Supabase.",
    });
    const missing = error.code === "42P01";
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json({ items: (data ?? []).map((r) => r.nombre) });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const b = body as Record<string, unknown>;
  const nombre = typeof b.nombre === "string" ? b.nombre.trim() : "";

  if (!nombre) {
    return NextResponse.json({ error: "Nombre obligatorio" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_formato_packaging")
    .upsert({ nombre }, { onConflict: "nombre" })
    .select("id, nombre")
    .single();

  if (error) {
    const formatted = formatSupabaseError(error, {
      missingTableHint: "Ejecutá supabase/migrations/027_v2_formato_packaging.sql en Supabase.",
    });
    const missing = error.code === "42P01";
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json({ ok: true, item: data });
}
