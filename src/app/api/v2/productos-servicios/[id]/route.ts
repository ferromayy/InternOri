import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import { validateProductoServicioInput } from "@/lib/v2/productos-servicios/validate";
import { NextResponse } from "next/server";

const DETAIL_SELECT = `
  id,
  tipo,
  nombre,
  codigo,
  descripcion,
  unidad_medida,
  activo,
  notas,
  created_at,
  v2_producto_material (
    id,
    insumo_id,
    material,
    cantidad,
    unidad,
    orden,
    notas,
    v2_insumo_materia_prima ( id, nombre, unidad_default )
  ),
  v2_producto_packaging_hecho (
    id,
    formato_packaging_id,
    formato,
    cantidad,
    v2_formato_packaging ( id, nombre )
  )
`;

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/028_v2_productos_servicios.sql y 034_v2_producto_packaging_hecho.sql en Supabase.";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("v2_producto_servicio")
    .select(DETAIL_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    const formatted = formatSupabaseError(error, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(error, "v2_producto_servicio");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }
  if (!data) {
    return NextResponse.json({ error: "Producto / servicio no encontrado" }, { status: 404 });
  }

  const item = {
    ...data,
    v2_producto_material: [...(data.v2_producto_material ?? [])].sort((a, b) => a.orden - b.orden),
    v2_producto_packaging_hecho: [...(data.v2_producto_packaging_hecho ?? [])].sort((a, b) =>
      a.formato.localeCompare(b.formato, "es"),
    ),
  };

  return NextResponse.json({ item });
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

  const parsed = validateProductoServicioInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("v2_producto_servicio")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: existingError.message }, { status: 502 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Producto / servicio no encontrado" }, { status: 404 });
  }

  const { producto, materiales } = parsed.data;

  const { error: updateError } = await supabase
    .from("v2_producto_servicio")
    .update(producto)
    .eq("id", id);

  if (updateError) {
    if (updateError.code === "23505") {
      return NextResponse.json({ error: "Ya existe un producto con ese código" }, { status: 409 });
    }
    return NextResponse.json({ error: updateError.message }, { status: 502 });
  }

  const { error: deleteMaterialsError } = await supabase
    .from("v2_producto_material")
    .delete()
    .eq("producto_id", id);

  if (deleteMaterialsError) {
    return NextResponse.json({ error: deleteMaterialsError.message }, { status: 502 });
  }

  if (materiales.length > 0) {
    const { error: materialesError } = await supabase.from("v2_producto_material").insert(
      materiales.map((line) => ({
        producto_id: id,
        ...line,
      })),
    );

    if (materialesError) {
      return NextResponse.json({ error: materialesError.message }, { status: 502 });
    }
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
    .from("v2_producto_servicio")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    const formatted = formatSupabaseError(existingError, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(existingError, "v2_producto_servicio");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Producto / servicio no encontrado" }, { status: 404 });
  }

  const { count: fraccionadosCount } = await supabase
    .from("v2_fraccionado")
    .select("id", { count: "exact", head: true })
    .eq("producto_id", id);

  if ((fraccionadosCount ?? 0) > 0) {
    return NextResponse.json(
      {
        error: `No se puede eliminar: hay ${fraccionadosCount} fraccionado(s) que usan este producto. Eliminá primero esos fraccionados en Producción.`,
      },
      { status: 409 },
    );
  }

  const { error: deleteError } = await supabase.from("v2_producto_servicio").delete().eq("id", id);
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
