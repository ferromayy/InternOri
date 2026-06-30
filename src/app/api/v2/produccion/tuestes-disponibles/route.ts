import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import type { TuesteDisponibleFraccion } from "@/lib/v2/produccion/fraccionado/types";
import { NextResponse } from "next/server";

const MIGRATION_HINT_TUESTE =
  "Ejecutá supabase/migrations/030_v2_produccion_tueste.sql en Supabase.";
const MIGRATION_HINT_FRACCIONADO =
  "Para descontar stock al fraccionar, ejecutá supabase/migrations/032_v2_fraccionado.sql.";

export async function GET() {
  const supabase = await createClient();

  const { data: tuestes, error: tuestesError } = await supabase
    .from("v2_tueste")
    .select("id, codigo, lote_interno, perfil, fecha_tueste, kg_tostado_salida")
    .order("created_at", { ascending: false })
    .limit(300);

  if (tuestesError) {
    const formatted = formatSupabaseError(tuestesError, { missingTableHint: MIGRATION_HINT_TUESTE });
    const missing = isMissingSupabaseTable(tuestesError, "v2_tueste");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  const tuesteIds = (tuestes ?? []).map((t) => t.id);
  const usadoPorTueste = new Map<string, number>();
  let fraccionadoWarning: string | undefined;

  if (tuesteIds.length > 0) {
    const { data: fracciones, error: fracError } = await supabase
      .from("v2_fraccionado")
      .select("tueste_id, kg_tostado_usado")
      .in("tueste_id", tuesteIds);

    if (fracError) {
      if (isMissingSupabaseTable(fracError, "v2_fraccionado")) {
        fraccionadoWarning = MIGRATION_HINT_FRACCIONADO;
      } else {
        return NextResponse.json({ error: fracError.message }, { status: 502 });
      }
    } else {
      for (const row of fracciones ?? []) {
        const prev = usadoPorTueste.get(row.tueste_id) ?? 0;
        usadoPorTueste.set(row.tueste_id, prev + Number(row.kg_tostado_usado));
      }
    }
  }

  const items: TuesteDisponibleFraccion[] = [];

  for (const row of tuestes ?? []) {
    const kg_tostado_salida = Number(row.kg_tostado_salida);
    if (!Number.isFinite(kg_tostado_salida) || kg_tostado_salida <= 0) continue;

    const kg_fraccionado_acumulado = usadoPorTueste.get(row.id) ?? 0;
    const kg_disponible = Math.max(0, kg_tostado_salida - kg_fraccionado_acumulado);

    items.push({
      tueste_id: row.id,
      codigo: row.codigo,
      lote_interno: row.lote_interno,
      perfil: row.perfil,
      fecha_tueste: row.fecha_tueste,
      kg_tostado_salida,
      kg_fraccionado_acumulado,
      kg_disponible,
    });
  }

  return NextResponse.json({
    items,
    warning: fraccionadoWarning,
  });
}
