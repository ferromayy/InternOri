import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import { fetchPackagingDisponible } from "@/lib/v2/productos-servicios/packaging-hecho";
import { NextResponse } from "next/server";

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/027_v2_formato_packaging.sql y 025_v2_registro_egresos.sql en Supabase.";

export async function GET() {
  const supabase = await createClient();
  const result = await fetchPackagingDisponible(supabase);

  if (!result.ok) {
    const formatted = formatSupabaseError(
      { message: result.error },
      { missingTableHint: MIGRATION_HINT },
    );
    const missing =
      isMissingSupabaseTable({ message: result.error }, "v2_formato_packaging") ||
      isMissingSupabaseTable({ message: result.error }, "v2_egreso");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json({ formatos: result.formatos });
}
