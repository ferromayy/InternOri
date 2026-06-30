import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError } from "@/lib/supabase/format-error";
import { validateProductoServicioInput } from "@/lib/v2/productos-servicios/validate";
import { NextResponse } from "next/server";

const LIST_SELECT = `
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

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_producto_servicio")
    .select(LIST_SELECT)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    const formatted = formatSupabaseError(error, { missingTableHint: MIGRATION_HINT });
    const missing =
      error.code === "42P01" ||
      error.message.includes("v2_producto_servicio") ||
      error.message.includes("v2_producto_packaging_hecho");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  const items = (data ?? []).map((row) => ({
    ...row,
    v2_producto_material: [...(row.v2_producto_material ?? [])].sort((a, b) => a.orden - b.orden),
    v2_producto_packaging_hecho: [...(row.v2_producto_packaging_hecho ?? [])].sort((a, b) =>
      a.formato.localeCompare(b.formato, "es"),
    ),
  }));

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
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

  const { producto, materiales } = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error: productoError } = await supabase
    .from("v2_producto_servicio")
    .insert(producto)
    .select("id")
    .single();

  if (productoError) {
    const formatted = formatSupabaseError(productoError, { missingTableHint: MIGRATION_HINT });
    const missing = productoError.code === "42P01" || productoError.message.includes("v2_producto_servicio");
    if (productoError.code === "23505") {
      return NextResponse.json({ error: "Ya existe un producto con ese código" }, { status: 409 });
    }
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  if (materiales.length > 0) {
    const { error: materialesError } = await supabase.from("v2_producto_material").insert(
      materiales.map((line) => ({
        producto_id: inserted.id,
        ...line,
      })),
    );

    if (materialesError) {
      await supabase.from("v2_producto_servicio").delete().eq("id", inserted.id);
      const formatted = formatSupabaseError(materialesError, { missingTableHint: MIGRATION_HINT });
      return NextResponse.json(formatted, { status: 502 });
    }
  }

  return NextResponse.json({ ok: true, id: inserted.id }, { status: 201 });
}
