import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError } from "@/lib/supabase/format-error";
import {
  insumosDesdeEgresos,
  sugeridosInsumoMateriaPrima,
} from "@/lib/v2/insumos-materia-prima/sugeridos";
import {
  mergeInsumoItems,
  type InsumoMateriaPrimaItem,
} from "@/lib/v2/insumos-materia-prima/types";
import { NextResponse } from "next/server";

const MIGRATION_HINT = "Ejecutá supabase/migrations/029_v2_insumo_materia_prima.sql en Supabase.";
const TIPO_OPERACION_INSUMOS = "insumos_materia_prima";

function isMissingTable(error: { code?: string; message?: string } | null, table: string) {
  return error?.code === "42P01" || (error?.message?.includes(table) ?? false);
}

export async function GET() {
  const supabase = await createClient();
  const warnings: string[] = [];

  const [catalogRes, tiposRes, egresosRes] = await Promise.all([
    supabase.from("v2_insumo_materia_prima").select("id, nombre, unidad_default").order("nombre"),
    supabase
      .from("v2_tipo_producto")
      .select("nombre")
      .eq("tipo_operacion", TIPO_OPERACION_INSUMOS)
      .order("nombre"),
    supabase
      .from("v2_egreso")
      .select("tipo_producto, descripcion, detalle, tipo_operacion, formulario")
      .or(`tipo_operacion.eq.${TIPO_OPERACION_INSUMOS},formulario.eq.insumo_productivo`)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  let catalog: InsumoMateriaPrimaItem[] = [];
  if (catalogRes.error) {
    if (isMissingTable(catalogRes.error, "v2_insumo_materia_prima")) {
      warnings.push(MIGRATION_HINT);
    } else {
      warnings.push(catalogRes.error.message);
    }
  } else {
    catalog = (catalogRes.data ?? []).map((row) => ({
      id: row.id,
      nombre: row.nombre,
      unidad_default: row.unidad_default,
      origen: "catalogo" as const,
    }));
  }

  const desdeTipos: InsumoMateriaPrimaItem[] =
    tiposRes.error && !isMissingTable(tiposRes.error, "v2_tipo_producto")
      ? []
      : (tiposRes.data ?? []).map((row) => ({
          id: null,
          nombre: row.nombre,
          unidad_default: null,
          origen: "egreso" as const,
        }));

  let desdeEgresos: InsumoMateriaPrimaItem[] = [];
  if (egresosRes.error) {
    if (isMissingTable(egresosRes.error, "v2_egreso")) {
      warnings.push("Ejecutá supabase/migrations/025_v2_registro_egresos.sql en Supabase.");
    } else {
      warnings.push(egresosRes.error.message);
    }
  } else {
    desdeEgresos = insumosDesdeEgresos(egresosRes.data ?? []);
  }

  const items = mergeInsumoItems([
    catalog,
    sugeridosInsumoMateriaPrima(),
    desdeTipos,
    desdeEgresos,
  ]);

  return NextResponse.json({
    items,
    warnings: warnings.length > 0 ? warnings : undefined,
  });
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
  const unidad_default =
    typeof b.unidad_default === "string" && b.unidad_default.trim()
      ? b.unidad_default.trim()
      : null;

  if (!nombre) {
    return NextResponse.json({ error: "Nombre obligatorio" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_insumo_materia_prima")
    .upsert({ nombre, unidad_default }, { onConflict: "nombre" })
    .select("id, nombre, unidad_default")
    .single();

  if (error) {
    const formatted = formatSupabaseError(error, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingTable(error, "v2_insumo_materia_prima");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json({
    ok: true,
    item: {
      id: data.id,
      nombre: data.nombre,
      unidad_default: data.unidad_default,
      origen: "catalogo" as const,
    },
  });
}
