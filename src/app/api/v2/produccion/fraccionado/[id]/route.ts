import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import {
  aplicarPackagingFraccionado,
  deshacerPackagingFraccionado,
} from "@/lib/v2/produccion/fraccionado/packaging-side-effects";
import { validateFraccionadoInput } from "@/lib/v2/produccion/fraccionado/validate";
import { NextResponse } from "next/server";

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/032_v2_fraccionado.sql y 033_v2_fraccionado_producto.sql en Supabase.";

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function kgDisponibleTuesteExcluyendo(
  supabase: Supabase,
  tuesteId: string,
  excludeFraccionadoId: string,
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
    .select("id, kg_tostado_usado")
    .eq("tueste_id", tuesteId);

  if (fracError && !isMissingSupabaseTable(fracError, "v2_fraccionado")) {
    return { ok: false, error: fracError.message };
  }

  const usado = (fracciones ?? [])
    .filter((f) => f.id !== excludeFraccionadoId)
    .reduce((acc, f) => acc + Number(f.kg_tostado_usado), 0);
  const disponible = Number(tueste.kg_tostado_salida) - usado;

  return {
    ok: true,
    disponible,
    lote_interno: tueste.lote_interno,
    perfil: tueste.perfil,
  };
}

async function validarProductoFraccion(
  supabase: Supabase,
  productoId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: producto, error } = await supabase
    .from("v2_producto_servicio")
    .select("id, tipo, activo")
    .eq("id", productoId)
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!producto) return { ok: false, error: "Producto no encontrado" };
  if (producto.tipo !== "producto") {
    return { ok: false, error: "Solo podés fraccionar ítems de tipo producto" };
  }
  if (!producto.activo) {
    return { ok: false, error: "El producto seleccionado no está activo" };
  }
  return { ok: true };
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

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const tueste_id = typeof record.tueste_id === "string" ? record.tueste_id.trim() : "";
  if (!tueste_id) {
    return NextResponse.json({ error: "Elegí el tueste de origen" }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("v2_fraccionado")
    .select("id, codigo, producto_id, cantidad_unidades, formato, tueste_id, kg_tostado_usado")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    const formatted = formatSupabaseError(existingError, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(existingError, "v2_fraccionado");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Fraccionado no encontrado" }, { status: 404 });
  }

  const stock = await kgDisponibleTuesteExcluyendo(supabase, tueste_id, id);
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
    return NextResponse.json(
      {
        error: `El tueste solo tiene ${(stock.disponible * 1000).toFixed(0)} g disponibles; estás intentando usar ${(parsed.data.kg_tostado_usado * 1000).toFixed(0)} g.`,
      },
      { status: 400 },
    );
  }

  const productoOk = await validarProductoFraccion(supabase, parsed.data.producto_id);
  if (!productoOk.ok) {
    return NextResponse.json({ error: productoOk.error }, { status: 400 });
  }

  // Revertir side-effects viejos
  if (existing.producto_id) {
    await deshacerPackagingFraccionado(
      supabase,
      existing.producto_id,
      id,
      Number(existing.cantidad_unidades),
      existing.formato,
    );
  }

  const { error: updateError } = await supabase
    .from("v2_fraccionado")
    .update({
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
    .eq("id", id);

  if (updateError) {
    // Intentar reaplicar packaging viejo si falló el update
    if (existing.producto_id) {
      await aplicarPackagingFraccionado(
        supabase,
        existing.producto_id,
        id,
        Number(existing.cantidad_unidades),
        existing.formato,
      );
    }
    return NextResponse.json({ error: updateError.message }, { status: 502 });
  }

  const packaging = await aplicarPackagingFraccionado(
    supabase,
    parsed.data.producto_id,
    id,
    parsed.data.cantidad_unidades,
    parsed.data.formato,
  );

  if (!packaging.ok) {
    return NextResponse.json(
      {
        error: `Fraccionado actualizado, pero falló el packaging: ${packaging.error}`,
      },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, id, codigo: existing.codigo });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("v2_fraccionado")
    .select("id, producto_id, cantidad_unidades, formato")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    const formatted = formatSupabaseError(existingError, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(existingError, "v2_fraccionado");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Fraccionado no encontrado" }, { status: 404 });
  }

  if (existing.producto_id) {
    const undo = await deshacerPackagingFraccionado(
      supabase,
      existing.producto_id,
      id,
      Number(existing.cantidad_unidades),
      existing.formato,
    );
    if (!undo.ok) {
      return NextResponse.json({ error: undo.error }, { status: 502 });
    }
  } else {
    await supabase.from("v2_producto_packaging_salida").delete().eq("fraccionado_id", id);
  }

  const { error: deleteError } = await supabase.from("v2_fraccionado").delete().eq("id", id);
  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
