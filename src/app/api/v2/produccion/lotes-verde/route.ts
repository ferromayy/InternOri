import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError } from "@/lib/supabase/format-error";
import type { LoteVerdeDisponible } from "@/lib/v2/produccion/types";
import { NextResponse } from "next/server";

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/025_v2_registro_egresos.sql y 030_v2_produccion_tueste.sql en Supabase.";

type CafeVerdeJoin = {
  lote_interno: string;
  variedad: string;
  origen: string;
  productor: string;
  kilos_recibidos: number;
};

type EgresoVerdeRow = {
  id: string;
  descripcion: string | null;
  v2_egreso_cafe_verde: CafeVerdeJoin | CafeVerdeJoin[] | null;
};

function pickCafeVerde(
  cv: CafeVerdeJoin | CafeVerdeJoin[] | null | undefined,
): CafeVerdeJoin | null {
  if (!cv) return null;
  return Array.isArray(cv) ? (cv[0] ?? null) : cv;
}

export async function GET() {
  const supabase = await createClient();

  const { data: lotes, error: lotesError } = await supabase
    .from("v2_egreso")
    .select(
      `
      id,
      descripcion,
      v2_egreso_cafe_verde (
        lote_interno,
        variedad,
        origen,
        productor,
        kilos_recibidos
      )
    `,
    )
    .eq("formulario", "cafe_verde")
    .order("created_at", { ascending: false })
    .limit(300);

  if (lotesError) {
    const formatted = formatSupabaseError(lotesError, { missingTableHint: MIGRATION_HINT });
    const missing = lotesError.code === "42P01";
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  const egresoIds = (lotes ?? []).map((l) => l.id);
  const usadoPorEgreso = new Map<string, number>();

  if (egresoIds.length > 0) {
    const { data: tuestes, error: tuesteError } = await supabase
      .from("v2_tueste")
      .select("egreso_id, kg_verde_entrada")
      .in("egreso_id", egresoIds);

    if (tuesteError && tuesteError.code !== "42P01") {
      return NextResponse.json({ error: tuesteError.message }, { status: 502 });
    }

    for (const row of tuestes ?? []) {
      const prev = usadoPorEgreso.get(row.egreso_id) ?? 0;
      usadoPorEgreso.set(row.egreso_id, prev + Number(row.kg_verde_entrada));
    }
  }

  const items: LoteVerdeDisponible[] = [];

  for (const row of (lotes ?? []) as EgresoVerdeRow[]) {
    const cv = pickCafeVerde(row.v2_egreso_cafe_verde);
    if (!cv?.lote_interno) continue;

    const kilos_recibidos = Number(cv.kilos_recibidos);
    if (!Number.isFinite(kilos_recibidos) || kilos_recibidos <= 0) continue;

    const kg_tostado_acumulado = usadoPorEgreso.get(row.id) ?? 0;
    const kg_disponible = kilos_recibidos - kg_tostado_acumulado;
    if (kg_disponible <= 0) continue;

    items.push({
      egreso_id: row.id,
      lote_interno: cv.lote_interno,
      variedad: cv.variedad,
      origen: cv.origen,
      productor: cv.productor,
      kilos_recibidos,
      kg_tostado_acumulado,
      kg_disponible,
      descripcion: row.descripcion ?? "",
    });
  }

  return NextResponse.json({ items });
}
