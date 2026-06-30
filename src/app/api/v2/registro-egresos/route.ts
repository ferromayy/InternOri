import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError } from "@/lib/supabase/format-error";
import { validateRegistroEgresoInput } from "@/lib/v2/registro-egresos/validate";
import { NextResponse } from "next/server";

const EGRESO_LIST_SELECT = `
  id,
  tipo_operacion,
  formulario,
  descripcion,
  unidad_medida,
  cantidad,
  tipo_producto,
  fecha_egreso,
  monto_total,
  moneda,
  proveedor,
  detalle,
  created_at,
  v2_egreso_cafe_verde ( lote_interno, origen, productor, variedad )
`;

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_egreso")
    .select(EGRESO_LIST_SELECT)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    const formatted = formatSupabaseError(error, {
      missingTableHint: "Ejecutá supabase/migrations/025_v2_registro_egresos.sql en Supabase.",
    });
    const missing = error.code === "42P01" || error.message.includes("v2_egreso");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = validateRegistroEgresoInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { egreso, cafe_verde } = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error: egresoError } = await supabase
    .from("v2_egreso")
    .insert(egreso)
    .select("id")
    .single();

  if (egresoError) {
    const formatted = formatSupabaseError(egresoError, {
      missingTableHint: "Ejecutá supabase/migrations/025_v2_registro_egresos.sql en Supabase.",
    });
    const missing = egresoError.code === "42P01" || egresoError.message.includes("v2_egreso");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  if (cafe_verde) {
    const { error: cvError } = await supabase.from("v2_egreso_cafe_verde").insert({
      egreso_id: inserted.id,
      ...cafe_verde,
    });

    if (cvError) {
      await supabase.from("v2_egreso").delete().eq("id", inserted.id);

      if (cvError.code === "23505") {
        return NextResponse.json(
          { error: `Ya existe un lote interno «${cafe_verde.lote_interno}»` },
          { status: 409 },
        );
      }

      return NextResponse.json({ error: cvError.message }, { status: 502 });
    }
  }

  return NextResponse.json({ ok: true, id: inserted.id }, { status: 201 });
}
