import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import { NextResponse } from "next/server";

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/032_v2_fraccionado.sql y 033_v2_fraccionado_producto.sql en Supabase.";

const SELECT = `
  id,
  codigo,
  fecha_fraccionado,
  kg_tostado_usado,
  lote_interno,
  perfil,
  created_at,
  v2_tueste ( codigo ),
  v2_producto_servicio ( nombre, codigo )
`;

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_fraccionado")
    .select(SELECT)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    const formatted = formatSupabaseError(error, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(error, "v2_fraccionado");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json({ items: data ?? [] });
}
