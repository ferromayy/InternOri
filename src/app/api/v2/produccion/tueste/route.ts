import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import { validateTuesteInput } from "@/lib/v2/produccion/validate";
import { NextResponse } from "next/server";

const LIST_SELECT = `
  id,
  codigo,
  egreso_id,
  lote_interno,
  fecha_tueste,
  perfil,
  kg_verde_entrada,
  kg_tostado_salida,
  merma_kg,
  notas,
  temperatura_dia,
  created_at,
  v2_tueste_alog (
    id,
    filename,
    created_at
  ),
  v2_egreso (
    v2_egreso_cafe_verde (
      variedad,
      origen,
      productor
    )
  )
`;

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/030_v2_produccion_tueste.sql y 031_v2_tueste_campos_alog.sql en Supabase.";

async function kgDisponibleEgreso(
  supabase: Awaited<ReturnType<typeof createClient>>,
  egresoId: string,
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
    .select("kg_verde_entrada")
    .eq("egreso_id", egresoId);

  if (tError && tError.code !== "42P01") return { ok: false, error: tError.message };

  const usado = (tuestes ?? []).reduce((acc, t) => acc + Number(t.kg_verde_entrada), 0);
  const disponible = Number(cv.kilos_recibidos) - usado;

  return { ok: true, disponible, lote_interno: cv.lote_interno };
}

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_tueste")
    .select(LIST_SELECT)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    const formatted = formatSupabaseError(error, { missingTableHint: MIGRATION_HINT });
    const missing = error.code === "42P01" || error.message.includes("v2_tueste");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  const tuestes = data ?? [];
  const usadoPorTueste = new Map<string, number>();

  if (tuestes.length > 0) {
    const { data: fracciones, error: fracError } = await supabase
      .from("v2_fraccionado")
      .select("tueste_id, kg_tostado_usado")
      .in(
        "tueste_id",
        tuestes.map((t) => t.id),
      );

    if (fracError && !isMissingSupabaseTable(fracError, "v2_fraccionado")) {
      return NextResponse.json({ error: fracError.message }, { status: 502 });
    }

    for (const row of fracciones ?? []) {
      const prev = usadoPorTueste.get(row.tueste_id) ?? 0;
      usadoPorTueste.set(row.tueste_id, prev + Number(row.kg_tostado_usado));
    }
  }

  const items = tuestes.map((t) => {
    const kg_fraccionado_acumulado = usadoPorTueste.get(t.id) ?? 0;
    const kg_tostado_actual = Number(t.kg_tostado_salida) - kg_fraccionado_acumulado;
    return { ...t, kg_fraccionado_acumulado, kg_tostado_actual };
  });

  return NextResponse.json({ items });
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

  const record = body as Record<string, unknown>;
  const rawEgresoId = record.egreso_id;
  const egreso_id = typeof rawEgresoId === "string" ? rawEgresoId.trim() : "";

  if (!egreso_id) {
    return NextResponse.json({ error: "Elegí el lote de café verde" }, { status: 400 });
  }

  const supabase = await createClient();
  const stock = await kgDisponibleEgreso(supabase, egreso_id);
  if (!stock.ok) {
    return NextResponse.json({ error: stock.error }, { status: 400 });
  }

  const parsed = validateTuesteInput(body, stock.lote_interno);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (parsed.data.kg_verde_entrada > stock.disponible) {
    return NextResponse.json(
      {
        error: `Solo hay ${(stock.disponible * 1000).toFixed(2)} g disponibles en el lote ${stock.lote_interno}`,
      },
      { status: 400 },
    );
  }

  const { data: inserted, error: insertError } = await supabase
    .from("v2_tueste")
    .insert({
      codigo: parsed.data.codigo,
      egreso_id: parsed.data.egreso_id,
      lote_interno: parsed.data.lote_interno,
      fecha_tueste: parsed.data.fecha_tueste,
      perfil: parsed.data.perfil,
      kg_verde_entrada: parsed.data.kg_verde_entrada,
      kg_tostado_salida: parsed.data.kg_tostado_salida,
      notas: parsed.data.detalle,
      temperatura_dia: parsed.data.temperatura_dia,
    })
    .select("id, codigo, merma_kg")
    .single();

  if (insertError) {
    const formatted = formatSupabaseError(insertError, { missingTableHint: MIGRATION_HINT });
    const missing = insertError.code === "42P01";
    if (insertError.code === "23505") {
      return NextResponse.json({ error: "Código de tueste duplicado, intentá de nuevo" }, { status: 409 });
    }
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json(
    {
      ok: true,
      ...inserted,
      merma_gr: Number(inserted.merma_kg) * 1000,
    },
    { status: 201 },
  );
}
