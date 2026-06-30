import type { createClient } from "@/lib/supabase/server";
import { esTipoPackaging } from "@/lib/v2/registro-egresos/producto";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type PackagingDisponible = {
  formato: string;
  formato_packaging_id: string | null;
  cantidad_sistema: number;
};

export type PackagingHechoLinea = {
  id: string;
  formato_packaging_id: string | null;
  formato: string;
  cantidad: number;
};

function textoFormato(detalle: Record<string, unknown>): string {
  const raw = detalle.formato_packaging;
  return typeof raw === "string" ? raw.trim() : "";
}

function esEgresoPackaging(row: {
  tipo_producto: string;
  detalle: Record<string, unknown> | null;
}): boolean {
  const detalle = row.detalle ?? {};
  if (detalle.es_packaging === true) return true;
  const formato = textoFormato(detalle);
  if (formato) return true;
  return esTipoPackaging(row.tipo_producto);
}

export async function fetchPackagingDisponible(
  supabase: Supabase,
): Promise<{ ok: true; formatos: PackagingDisponible[] } | { ok: false; error: string }> {
  const { data: catalogo, error: catError } = await supabase
    .from("v2_formato_packaging")
    .select("id, nombre")
    .order("nombre");

  if (catError) return { ok: false, error: catError.message };

  const totales = new Map<string, { id: string | null; cantidad: number }>();

  for (const row of catalogo ?? []) {
    totales.set(row.nombre, { id: row.id, cantidad: 0 });
  }

  const { data: egresos, error: egError } = await supabase
    .from("v2_egreso")
    .select("tipo_producto, cantidad, detalle")
    .eq("formulario", "insumo_productivo");

  if (egError) return { ok: false, error: egError.message };

  for (const row of egresos ?? []) {
    const detalle =
      row.detalle && typeof row.detalle === "object" && !Array.isArray(row.detalle)
        ? (row.detalle as Record<string, unknown>)
        : {};
    if (!esEgresoPackaging({ tipo_producto: row.tipo_producto, detalle })) continue;

    const formato = textoFormato(detalle) || row.tipo_producto.trim();
    if (!formato) continue;

    const qty = Number(row.cantidad);
    if (!Number.isFinite(qty) || qty <= 0) continue;

    const prev = totales.get(formato) ?? { id: null, cantidad: 0 };
    totales.set(formato, { id: prev.id, cantidad: prev.cantidad + qty });
  }

  const formatos = [...totales.entries()]
    .map(([formato, meta]) => ({
      formato,
      formato_packaging_id: meta.id,
      cantidad_sistema: meta.cantidad,
    }))
    .sort((a, b) => a.formato.localeCompare(b.formato, "es"));

  return { ok: true, formatos };
}

export async function resolveFormatoPackagingId(
  supabase: Supabase,
  nombre: string,
): Promise<string | null> {
  const trimmed = nombre.trim();
  if (!trimmed) return null;

  const { data: existing } = await supabase
    .from("v2_formato_packaging")
    .select("id")
    .eq("nombre", trimmed)
    .maybeSingle();

  if (existing?.id) return existing.id;

  const { data: inserted, error } = await supabase
    .from("v2_formato_packaging")
    .upsert({ nombre: trimmed }, { onConflict: "nombre" })
    .select("id")
    .single();

  if (error || !inserted) return null;
  return inserted.id;
}

export type IncrementoPackagingHecho = {
  formato: string;
  cantidad: number;
};

export async function incrementarPackagingHecho(
  supabase: Supabase,
  productoId: string,
  incrementos: IncrementoPackagingHecho[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  for (const inc of incrementos) {
    const formato = inc.formato.trim();
    if (!formato || inc.cantidad <= 0) continue;

    const formatoId = await resolveFormatoPackagingId(supabase, formato);

    const { data: existing } = await supabase
      .from("v2_producto_packaging_hecho")
      .select("id, cantidad")
      .eq("producto_id", productoId)
      .eq("formato", formato)
      .maybeSingle();

    if (existing?.id) {
      const nueva = Number(existing.cantidad) + inc.cantidad;
      const { error } = await supabase
        .from("v2_producto_packaging_hecho")
        .update({ cantidad: nueva, formato_packaging_id: formatoId })
        .eq("id", existing.id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("v2_producto_packaging_hecho").insert({
        producto_id: productoId,
        formato,
        formato_packaging_id: formatoId,
        cantidad: inc.cantidad,
      });
      if (error) return { ok: false, error: error.message };
    }
  }

  return { ok: true };
}

export async function descontarPackagingHechoFraccionado(
  supabase: Supabase,
  productoId: string,
  cantidadUnidades: number,
  formatoFraccionado: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Number.isFinite(cantidadUnidades) || cantidadUnidades <= 0) {
    return { ok: true };
  }

  const { data: lineas, error } = await supabase
    .from("v2_producto_packaging_hecho")
    .select("id, formato, cantidad, formato_packaging_id")
    .eq("producto_id", productoId);

  if (error) return { ok: false, error: error.message };

  const targets =
    (lineas ?? []).length > 0
      ? lineas.map((l) => ({ formato: l.formato, id: l.id, cantidad: Number(l.cantidad) }))
      : [{ formato: formatoFraccionado.trim() || "Sin formato", id: null as string | null, cantidad: 0 }];

  for (const target of targets) {
    const formatoId = await resolveFormatoPackagingId(supabase, target.formato);
    const nueva = target.cantidad - cantidadUnidades;

    if (target.id) {
      const { error: updateError } = await supabase
        .from("v2_producto_packaging_hecho")
        .update({ cantidad: nueva, formato_packaging_id: formatoId })
        .eq("id", target.id);
      if (updateError) return { ok: false, error: updateError.message };
    } else {
      const { error: insertError } = await supabase.from("v2_producto_packaging_hecho").insert({
        producto_id: productoId,
        formato: target.formato,
        formato_packaging_id: formatoId,
        cantidad: nueva,
      });
      if (insertError) return { ok: false, error: insertError.message };
    }
  }

  return { ok: true };
}
