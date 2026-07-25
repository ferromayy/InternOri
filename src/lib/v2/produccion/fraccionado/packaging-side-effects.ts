import type { createClient } from "@/lib/supabase/server";
import {
  descontarPackagingHechoFraccionado,
  incrementarPackagingHecho,
} from "@/lib/v2/productos-servicios/packaging-hecho";
import { registrarPackagingSalidaFraccionado } from "@/lib/v2/productos-servicios/hecho-salida";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export async function revertirPackagingFraccionado(
  supabase: Supabase,
  productoId: string,
  cantidadUnidades: number,
  formato: string,
) {
  const { data: lineasPkg } = await supabase
    .from("v2_producto_packaging_hecho")
    .select("formato")
    .eq("producto_id", productoId);
  const revertPkg =
    (lineasPkg ?? []).length > 0
      ? (lineasPkg ?? []).map((l) => ({
          formato: l.formato,
          cantidad: cantidadUnidades,
        }))
      : [{ formato, cantidad: cantidadUnidades }];
  return incrementarPackagingHecho(supabase, productoId, revertPkg);
}

export async function aplicarPackagingFraccionado(
  supabase: Supabase,
  productoId: string,
  fraccionadoId: string,
  cantidadUnidades: number,
  formato: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const descuento = await descontarPackagingHechoFraccionado(
    supabase,
    productoId,
    cantidadUnidades,
    formato,
  );
  if (!descuento.ok) return descuento;

  const salida = await registrarPackagingSalidaFraccionado(
    supabase,
    productoId,
    fraccionadoId,
    cantidadUnidades,
    formato,
  );
  if (!salida.ok) {
    await revertirPackagingFraccionado(supabase, productoId, cantidadUnidades, formato);
    return salida;
  }

  return { ok: true };
}

export async function deshacerPackagingFraccionado(
  supabase: Supabase,
  productoId: string,
  fraccionadoId: string,
  cantidadUnidades: number,
  formato: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await supabase.from("v2_producto_packaging_salida").delete().eq("fraccionado_id", fraccionadoId);
  const revert = await revertirPackagingFraccionado(
    supabase,
    productoId,
    cantidadUnidades,
    formato,
  );
  if (!revert.ok) return revert;
  return { ok: true };
}
