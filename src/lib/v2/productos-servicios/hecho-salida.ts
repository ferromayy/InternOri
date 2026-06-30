import type { createClient } from "@/lib/supabase/server";
import { resolveFormatoPackagingId } from "./packaging-hecho";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export async function registrarPackagingSalidaFraccionado(
  supabase: Supabase,
  productoId: string,
  fraccionadoId: string,
  cantidadUnidades: number,
  formatoFraccionado: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Number.isFinite(cantidadUnidades) || cantidadUnidades <= 0) return { ok: true };

  const { data: lineas, error } = await supabase
    .from("v2_producto_packaging_hecho")
    .select("formato, formato_packaging_id")
    .eq("producto_id", productoId);

  if (error) return { ok: false, error: error.message };

  const formatos =
    (lineas ?? []).length > 0
      ? lineas.map((l) => ({
          formato: l.formato,
          formato_packaging_id: l.formato_packaging_id as string | null,
        }))
      : [{ formato: formatoFraccionado.trim() || "Sin formato", formato_packaging_id: null as string | null }];

  const rows = [];
  for (const f of formatos) {
    const formatoId =
      f.formato_packaging_id || (await resolveFormatoPackagingId(supabase, f.formato));
    rows.push({
      producto_id: productoId,
      fraccionado_id: fraccionadoId,
      formato: f.formato,
      formato_packaging_id: formatoId,
      cantidad: cantidadUnidades,
    });
  }

  const { error: insertError } = await supabase.from("v2_producto_packaging_salida").insert(rows);
  if (insertError) return { ok: false, error: insertError.message };
  return { ok: true };
}
