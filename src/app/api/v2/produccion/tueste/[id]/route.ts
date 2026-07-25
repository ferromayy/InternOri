import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import { validateTuesteInput } from "@/lib/v2/produccion/validate";
import { NextResponse } from "next/server";

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/030_v2_produccion_tueste.sql y 031_v2_tueste_campos_alog.sql en Supabase.";

async function kgDisponibleEgresoExcluyendo(
  supabase: Awaited<ReturnType<typeof createClient>>,
  egresoId: string,
  excludeTuesteId: string,
): Promise<{ ok: true; disponible: number; lote_interno: string } | { ok: false; error: string }> {
  const { data: cv, error: cvError } = await supabase
    .from("v2_egreso_cafe_verde")
    .select("lote_interno, kilos_recibidos")
    .eq("egreso_id", egresoId)
    .maybeSingle();

  if (cvError) return { ok: false, error: cvError.message };
  if (!cv) return { ok: false, error: "Lote de café verde no encontrado" };

  const { data: tuestes, error: tError } = await supabase
    .from("v2_tueste")
    .select("id, kg_verde_entrada")
    .eq("egreso_id", egresoId);

  if (tError && tError.code !== "42P01") return { ok: false, error: tError.message };

  const usado = (tuestes ?? [])
    .filter((t) => t.id !== excludeTuesteId)
    .reduce((acc, t) => acc + Number(t.kg_verde_entrada), 0);
  const disponible = Number(cv.kilos_recibidos) - usado;

  return { ok: true, disponible, lote_interno: cv.lote_interno };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const egreso_id =
    typeof record.egreso_id === "string" ? record.egreso_id.trim() : "";
  if (!egreso_id) {
    return NextResponse.json({ error: "Elegí el lote de café verde" }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("v2_tueste")
    .select("id, codigo, egreso_id")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    const formatted = formatSupabaseError(existingError, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(existingError, "v2_tueste");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Tueste no encontrado" }, { status: 404 });
  }

  const stock = await kgDisponibleEgresoExcluyendo(supabase, egreso_id, id);
  if (!stock.ok) {
    return NextResponse.json({ error: stock.error }, { status: 400 });
  }

  const parsed = validateTuesteInput(body, stock.lote_interno);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (parsed.data.kg_verde_entrada > stock.disponible + 1e-9) {
    return NextResponse.json(
      {
        error: `Solo hay ${(stock.disponible * 1000).toFixed(2)} g disponibles en el lote ${stock.lote_interno}`,
      },
      { status: 400 },
    );
  }

  const { data: fracciones, error: fracError } = await supabase
    .from("v2_fraccionado")
    .select("kg_tostado_usado")
    .eq("tueste_id", id);

  if (fracError && !isMissingSupabaseTable(fracError, "v2_fraccionado")) {
    return NextResponse.json({ error: fracError.message }, { status: 502 });
  }

  const kgUsadoFraccionado = (fracciones ?? []).reduce(
    (acc, f) => acc + Number(f.kg_tostado_usado),
    0,
  );
  if (parsed.data.kg_tostado_salida + 1e-9 < kgUsadoFraccionado) {
    return NextResponse.json(
      {
        error: `Ya hay ${(kgUsadoFraccionado * 1000).toFixed(0)} g fraccionados de este tueste; no podés bajar el tostado por debajo de eso.`,
      },
      { status: 400 },
    );
  }

  const { error: updateError } = await supabase
    .from("v2_tueste")
    .update({
      egreso_id: parsed.data.egreso_id,
      lote_interno: parsed.data.lote_interno,
      fecha_tueste: parsed.data.fecha_tueste,
      perfil: parsed.data.perfil,
      kg_verde_entrada: parsed.data.kg_verde_entrada,
      kg_tostado_salida: parsed.data.kg_tostado_salida,
      notas: parsed.data.detalle,
      temperatura_dia: parsed.data.temperatura_dia,
    })
    .eq("id", id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 502 });
  }

  return NextResponse.json({ ok: true, id, codigo: existing.codigo });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("v2_tueste")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    const formatted = formatSupabaseError(existingError, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(existingError, "v2_tueste");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Tueste no encontrado" }, { status: 404 });
  }

  const { count: fracCount } = await supabase
    .from("v2_fraccionado")
    .select("id", { count: "exact", head: true })
    .eq("tueste_id", id);

  if ((fracCount ?? 0) > 0) {
    return NextResponse.json(
      {
        error: `No se puede eliminar: hay ${fracCount} fraccionado(s) de este tueste. Eliminá primero esos fraccionados.`,
      },
      { status: 409 },
    );
  }

  const { data: alogs } = await supabase
    .from("v2_tueste_alog")
    .select("storage_path")
    .eq("tueste_id", id);

  const paths = (alogs ?? []).map((a) => a.storage_path).filter(Boolean);
  if (paths.length > 0) {
    await supabase.storage.from("v2-tueste-alog").remove(paths);
  }

  const { error: deleteError } = await supabase.from("v2_tueste").delete().eq("id", id);
  if (deleteError) {
    if (deleteError.code === "23503") {
      return NextResponse.json(
        { error: "No se puede eliminar: hay fraccionados vinculados." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: deleteError.message }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
