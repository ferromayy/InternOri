import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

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
  const tipoOperacion = typeof b.tipoOperacion === "string" ? b.tipoOperacion.trim() : "";
  const nombre = typeof b.nombre === "string" ? b.nombre.trim() : "";

  if (!tipoOperacion || !nombre) {
    return NextResponse.json({ error: "Tipo de operación y nombre obligatorios" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_tipo_producto")
    .upsert({ tipo_operacion: tipoOperacion, nombre }, { onConflict: "tipo_operacion,nombre" })
    .select("id, nombre")
    .single();

  if (error) {
    const missing = error.code === "42P01";
    return NextResponse.json(
      {
        error: error.message,
        hint: missing
          ? "Ejecutá supabase/migrations/025_v2_registro_egresos.sql en Supabase."
          : undefined,
      },
      { status: missing ? 503 : 502 },
    );
  }

  return NextResponse.json({ ok: true, item: data });
}

export async function GET(request: Request) {
  const tipoOperacion = new URL(request.url).searchParams.get("tipo_operacion")?.trim();
  if (!tipoOperacion) {
    return NextResponse.json({ error: "Falta tipo_operacion" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_tipo_producto")
    .select("nombre")
    .eq("tipo_operacion", tipoOperacion)
    .order("nombre");

  if (error) {
    const missing = error.code === "42P01";
    return NextResponse.json(
      { error: error.message, hint: missing ? "Ejecutá migración 025." : undefined },
      { status: missing ? 503 : 502 },
    );
  }

  return NextResponse.json({ items: (data ?? []).map((r) => r.nombre) });
}
