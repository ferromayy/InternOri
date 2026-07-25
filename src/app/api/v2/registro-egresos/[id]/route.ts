import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import { validateRegistroEgresoInput } from "@/lib/v2/registro-egresos/validate";
import { NextResponse } from "next/server";

const DETAIL_SELECT = `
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
  v2_egreso_cafe_verde (
    lote_interno,
    origen,
    region,
    productor,
    finca,
    variedad,
    proceso,
    cosecha,
    altitud_msnm,
    humedad_pct,
    actividad_agua,
    densidad_g_l,
    puntaje_sca,
    precio_por_kg,
    moneda_precio,
    kilos_recibidos,
    importador,
    numero_factura,
    certificados,
    notas_calidad,
    notas_trazabilidad
  )
`;

const MIGRATION_HINT = "Ejecutá supabase/migrations/025_v2_registro_egresos.sql en Supabase.";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("v2_egreso")
    .select(DETAIL_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    const formatted = formatSupabaseError(error, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(error, "v2_egreso");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }
  if (!data) {
    return NextResponse.json({ error: "Egreso no encontrado" }, { status: 404 });
  }

  return NextResponse.json({ item: data });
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

  const parsed = validateRegistroEgresoInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("v2_egreso")
    .select("id, formulario")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: existingError.message }, { status: 502 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Egreso no encontrado" }, { status: 404 });
  }

  const { egreso, cafe_verde } = parsed.data;

  const { error: updateError } = await supabase.from("v2_egreso").update(egreso).eq("id", id);
  if (updateError) {
    if (updateError.code === "23505") {
      return NextResponse.json({ error: "Conflicto de datos únicos al actualizar" }, { status: 409 });
    }
    return NextResponse.json({ error: updateError.message }, { status: 502 });
  }

  if (cafe_verde) {
    const { error: cvError } = await supabase.from("v2_egreso_cafe_verde").upsert({
      egreso_id: id,
      ...cafe_verde,
    });
    if (cvError) {
      if (cvError.code === "23505") {
        return NextResponse.json(
          { error: `Ya existe un lote interno «${String(cafe_verde.lote_interno)}»` },
          { status: 409 },
        );
      }
      return NextResponse.json({ error: cvError.message }, { status: 502 });
    }
  } else if (existing.formulario === "cafe_verde") {
    // Cambió de café verde a otro formulario: borrar extensión si no hay tuestes
    const { count } = await supabase
      .from("v2_tueste")
      .select("id", { count: "exact", head: true })
      .eq("egreso_id", id);
    if ((count ?? 0) > 0) {
      return NextResponse.json(
        {
          error:
            "No podés cambiar el tipo de este egreso: ya tiene tuestes asociados. Eliminá los tuestes primero.",
        },
        { status: 409 },
      );
    }
    await supabase.from("v2_egreso_cafe_verde").delete().eq("egreso_id", id);
  }

  return NextResponse.json({ ok: true, id });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("v2_egreso")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    const formatted = formatSupabaseError(existingError, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(existingError, "v2_egreso");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Egreso no encontrado" }, { status: 404 });
  }

  const { count: tuestesCount } = await supabase
    .from("v2_tueste")
    .select("id", { count: "exact", head: true })
    .eq("egreso_id", id);

  if ((tuestesCount ?? 0) > 0) {
    return NextResponse.json(
      {
        error: `No se puede eliminar: hay ${tuestesCount} tueste(s) que usan este egreso. Eliminá primero esos tuestes en Producción.`,
      },
      { status: 409 },
    );
  }

  const { error: deleteError } = await supabase.from("v2_egreso").delete().eq("id", id);
  if (deleteError) {
    if (deleteError.code === "23503") {
      return NextResponse.json(
        { error: "No se puede eliminar: hay registros de producción vinculados." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: deleteError.message }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
