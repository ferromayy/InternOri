import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import { descontarPackagingHechoFraccionado, incrementarPackagingHecho } from "@/lib/v2/productos-servicios/packaging-hecho";
import { registrarPackagingSalidaFraccionado } from "@/lib/v2/productos-servicios/hecho-salida";
import { validateFraccionadoInput } from "@/lib/v2/produccion/fraccionado/validate";
import type { FraccionadoInsertPayload } from "@/lib/v2/produccion/fraccionado/validate";
import { NextResponse } from "next/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function revertirPackagingFraccionado(supabase: Supabase, data: FraccionadoInsertPayload) {
  const { data: lineasPkg } = await supabase
    .from("v2_producto_packaging_hecho")
    .select("formato")
    .eq("producto_id", data.producto_id);
  const revertPkg =
    (lineasPkg ?? []).length > 0
      ? (lineasPkg ?? []).map((l) => ({
          formato: l.formato,
          cantidad: data.cantidad_unidades,
        }))
      : [{ formato: data.formato, cantidad: data.cantidad_unidades }];
  await incrementarPackagingHecho(supabase, data.producto_id, revertPkg);
}

const LIST_SELECT = `
  id,
  codigo,
  tueste_id,
  producto_id,
  lote_interno,
  perfil,
  fecha_fraccionado,
  formato,
  peso_unidad_gr,
  cantidad_unidades,
  kg_tostado_usado,
  notas,
  created_at,
  v2_tueste (
    codigo,
    fecha_tueste
  ),
  v2_producto_servicio (
    nombre,
    codigo,
    unidad_medida
  )
`;

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/032_v2_fraccionado.sql, 033_v2_fraccionado_producto.sql y 034_v2_producto_packaging_hecho.sql en Supabase.";

async function kgDisponibleTueste(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tuesteId: string,
): Promise<
  | { ok: true; disponible: number; lote_interno: string; perfil: string }
  | { ok: false; error: string }
> {
  const { data: tueste, error: tuesteError } = await supabase
    .from("v2_tueste")
    .select("id, lote_interno, perfil, kg_tostado_salida")
    .eq("id", tuesteId)
    .maybeSingle();

  if (tuesteError) return { ok: false, error: tuesteError.message };
  if (!tueste) return { ok: false, error: "Tueste no encontrado" };

  const { data: fracciones, error: fracError } = await supabase
    .from("v2_fraccionado")
    .select("kg_tostado_usado")
    .eq("tueste_id", tuesteId);

  if (fracError && !isMissingSupabaseTable(fracError, "v2_fraccionado")) {
    return { ok: false, error: fracError.message };
  }

  const usado = (fracciones ?? []).reduce((acc, f) => acc + Number(f.kg_tostado_usado), 0);
  const disponible = Number(tueste.kg_tostado_salida) - usado;

  return {
    ok: true,
    disponible,
    lote_interno: tueste.lote_interno,
    perfil: tueste.perfil,
  };
}

async function validarProductoFraccion(
  supabase: Awaited<ReturnType<typeof createClient>>,
  productoId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: producto, error } = await supabase
    .from("v2_producto_servicio")
    .select("id, tipo, activo")
    .eq("id", productoId)
    .maybeSingle();

  if (error) {
    if (isMissingSupabaseTable(error, "v2_producto_servicio")) {
      return {
        ok: false,
        error: "Falta el catálogo de productos. Ejecutá 028_v2_productos_servicios.sql en Supabase.",
      };
    }
    return { ok: false, error: error.message };
  }

  if (!producto) return { ok: false, error: "Producto no encontrado" };
  if (producto.tipo !== "producto") {
    return { ok: false, error: "Solo podés fraccionar ítems de tipo producto" };
  }
  if (!producto.activo) {
    return { ok: false, error: "El producto seleccionado no está activo" };
  }

  return { ok: true };
}

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v2_fraccionado")
    .select(LIST_SELECT)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    const formatted = formatSupabaseError(error, { missingTableHint: MIGRATION_HINT });
    const missing = error.code === "42P01" || error.message.includes("v2_fraccionado");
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

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const rawTuesteId = record.tueste_id;
  const tueste_id = typeof rawTuesteId === "string" ? rawTuesteId.trim() : "";

  if (!tueste_id) {
    return NextResponse.json({ error: "Elegí el tueste de origen" }, { status: 400 });
  }

  const supabase = await createClient();
  const stock = await kgDisponibleTueste(supabase, tueste_id);
  if (!stock.ok) {
    return NextResponse.json({ error: stock.error }, { status: 400 });
  }

  const parsed = validateFraccionadoInput(body, {
    lote_interno: stock.lote_interno,
    perfil: stock.perfil,
  });
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (parsed.data.kg_tostado_usado > stock.disponible + 1e-9) {
    const dispGr = (stock.disponible * 1000).toFixed(0);
    const pedidoGr = (parsed.data.kg_tostado_usado * 1000).toFixed(0);
    return NextResponse.json(
      {
        error: `El tueste solo tiene ${dispGr} g disponibles; estás intentando usar ${pedidoGr} g.`,
      },
      { status: 400 },
    );
  }

  const productoOk = await validarProductoFraccion(supabase, parsed.data.producto_id);
  if (!productoOk.ok) {
    return NextResponse.json({ error: productoOk.error }, { status: 400 });
  }

  const { data: inserted, error: insertError } = await supabase
    .from("v2_fraccionado")
    .insert({
      codigo: parsed.data.codigo,
      tueste_id: parsed.data.tueste_id,
      producto_id: parsed.data.producto_id,
      lote_interno: parsed.data.lote_interno,
      perfil: parsed.data.perfil,
      fecha_fraccionado: parsed.data.fecha_fraccionado,
      formato: parsed.data.formato,
      peso_unidad_gr: parsed.data.peso_unidad_gr,
      cantidad_unidades: parsed.data.cantidad_unidades,
      kg_tostado_usado: parsed.data.kg_tostado_usado,
      notas: parsed.data.notas,
    })
    .select("id, codigo, cantidad_unidades, kg_tostado_usado")
    .single();

  if (insertError) {
    const formatted = formatSupabaseError(insertError, { missingTableHint: MIGRATION_HINT });
    const missing = insertError.code === "42P01";
    if (insertError.code === "23505") {
      return NextResponse.json({ error: "Código de fraccionado duplicado, intentá de nuevo" }, { status: 409 });
    }
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  if (!inserted) {
    return NextResponse.json({ error: "No se pudo crear el fraccionado" }, { status: 502 });
  }

  const descuento = await descontarPackagingHechoFraccionado(
    supabase,
    parsed.data.producto_id,
    parsed.data.cantidad_unidades,
    parsed.data.formato,
  );

  if (!descuento.ok) {
    await supabase.from("v2_fraccionado").delete().eq("id", inserted.id);
    const formatted = formatSupabaseError(
      { message: descuento.error },
      {
        missingTableHint:
          "Ejecutá supabase/migrations/034_v2_producto_packaging_hecho.sql y 035_v2_packaging_hecho_negativo.sql en Supabase.",
      },
    );
    const missing = isMissingSupabaseTable({ message: descuento.error }, "v2_producto_packaging_hecho");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  const salidaPackaging = await registrarPackagingSalidaFraccionado(
    supabase,
    parsed.data.producto_id,
    inserted.id,
    parsed.data.cantidad_unidades,
    parsed.data.formato,
  );

  if (!salidaPackaging.ok) {
    await revertirPackagingFraccionado(supabase, parsed.data);
    await supabase.from("v2_fraccionado").delete().eq("id", inserted.id);
    const formatted = formatSupabaseError(
      { message: salidaPackaging.error },
      { missingTableHint: "Ejecutá supabase/migrations/037_v2_hecho_salidas.sql en Supabase." },
    );
    const missing = isMissingSupabaseTable({ message: salidaPackaging.error }, "v2_producto_packaging_salida");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json(
    {
      ok: true,
      ...inserted,
      kg_tostado_usado_gr: Number(inserted.kg_tostado_usado) * 1000,
    },
    { status: 201 },
  );
}
